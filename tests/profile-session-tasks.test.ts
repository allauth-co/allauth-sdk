import assert from "node:assert/strict";
import test from "node:test";
import { createAllAuthProxy as nextProxy } from "@allauth/react/next";
import {
	AllAuthProvider,
	ProfileEmails,
	SessionTasks,
	TrustedDevices,
} from "@allauth/react/ui";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createAllAuthClient as jsClient } from "../packages/js/src/sdk-js/index.ts";
import { publicSDKConfiguration } from "../packages/react/branding.ts";
import { createAllAuthClient as reactClient } from "../packages/react/client.ts";
import { createAllAuthProxy as portableProxy } from "../packages/server/src/sdk/next.ts";

const origin = "https://app.example";
const prefix = "__Secure-allauth_project_fixture-app.";
const enrolled = {
	method: "totp",
	totpURI: "otpauth://totp/App?secret=ABCDEFGHIJKLMNOP",
	backupCodes: ["recovery-one", "recovery-two"],
};
const task = { sessionTaskRedirect: true, task: "select-organization" };
const pending = {
	...task,
	organizations: [{ id: "org", name: "Example" }],
	hasMore: false,
};
const mfa = {
	sessionTaskRedirect: true,
	task: "enroll-mfa",
	passwordRequired: true,
};
const completed = {
	session: { id: "session", userId: "one" },
	user: { id: "one", emailVerified: true },
};

test("an unexpected task result never completes sign-in", async (t) => {
	let value: object = completed;
	t.mock.method(globalThis, "fetch", async () => Response.json(value));
	const client = reactClient("/api/allauth", () =>
		assert.fail("unexpected second factor"),
	);
	assert.equal(
		(await client.sessionTasks.status()).error?.code,
		"INVALID_RESPONSE",
	);
	value = { ...completed, user: { id: "other" } };
	assert.equal(
		(await client.sessionTasks.verifyMfa({ code: "123456" })).error?.code,
		"INVALID_RESPONSE",
	);
	value = { ...pending, ...completed };
	assert.equal(
		(await client.sessionTasks.selectOrganization({ organizationId: "org" }))
			.error?.code,
		"INVALID_RESPONSE",
	);
	value = { redirect: true, url: "/account" };
	assert.equal(
		(await client.sessionTasks.cancel()).error?.code,
		"INVALID_RESPONSE",
	);
});
const contacts = {
	primary: "one@example.test",
	addresses: [
		{
			id: "other",
			email: "other@example.test",
			verifiedAt: "2026-01-01T00:00:00Z",
		},
	],
	canPromote: true,
};
const devices = {
	devices: [{ id: "browser", kind: "mfa", current: true }],
	hasMore: false,
	reverification: { method: "password-totp", fresh: false, seconds: 300 },
};
const json = {
	"content-type": "application/json",
	accept: "application/json",
	origin,
};
const routes = [
	"session-tasks/verify-sms",
	"phone-number/confirm-sign-up",
	"sign-up/phone-number",
	"profile/emails/request",
	"profile/emails/verify",
	"session-tasks/status",
	"session-tasks/select-organization",
	"session-tasks/start-mfa",
	"session-tasks/verify-mfa",
	"session-tasks/cancel",
	"session/devices",
	"session/forget-device",
	"session/reverify",
];

for (const [name, create] of [
	["Next.js", nextProxy],
	["portable", portableProxy],
] as const) {
	const proxy = create({
		project: "fixture-app",
		proxySecret: "a".repeat(64),
		appOrigin: origin,
	});
	const send = (
		endpoint: string,
		method = "POST",
		headers: HeadersInit = json,
		query = "",
	) =>
		proxy(
			new Request(origin + "/api/allauth/" + endpoint + query, {
				method,
				headers,
				body: method === "POST" ? "{}" : undefined,
			}),
			{ params: Promise.resolve({ all: endpoint.split("/") }) },
		);
	test(
		name +
			" keeps phone sign-up cookies private and sends the challenge only where required",
		async (t) => {
			t.mock.method(
				globalThis,
				"fetch",
				async (url: URL, init: RequestInit) => {
					const endpoint = new URL(url).pathname.split("/auth/")[1];
					const challenge = new Headers(init.headers).get(
						"x-allauth-challenge",
					);
					assert.equal(
						challenge,
						endpoint === "sign-up/phone-number" ||
							endpoint === "phone-number/send-otp"
							? "fixture"
							: null,
					);
					return Response.json(
						{ verified: true },
						{
							headers: {
								"set-cookie":
									prefix + "phone_signup=proof; Domain=allauth.co; Path=/auth",
							},
						},
					);
				},
			);
			for (const endpoint of [
				"phone-number/send-otp",
				"phone-number/confirm-sign-up",
				"sign-up/phone-number",
				"session-tasks/verify-sms",
			]) {
				const result = await send(endpoint, "POST", {
					...json,
					"x-allauth-challenge": "fixture",
				});
				assert.equal(result.status, 200);
				assert.deepEqual(result.headers.getSetCookie(), [
					prefix + "phone_signup=proof; Path=/; HttpOnly; Secure",
				]);
			}
		},
	);
	test(
		name +
			" accepts only the named browser operations and does not forward unsupported requests",
		async (t) => {
			const network = t.mock.method(globalThis, "fetch", async () =>
				Response.json({}),
			);
			for (const endpoint of routes) {
				assert.equal((await send(endpoint, "GET")).status, 404);
				assert.equal(
					(await send(endpoint, "POST", json, "?proof=none")).status,
					404,
				);
				assert.equal(
					(
						await send(endpoint, "POST", {
							...json,
							origin: "https://other.example",
						})
					).status,
					403,
				);
				assert.equal(
					(
						await send(endpoint, "POST", {
							...json,
							authorization: "Bearer fixture",
						})
					).status,
					403,
				);
				assert.equal(
					(
						await send(endpoint, "POST", {
							...json,
							"content-type": "text/plain",
						})
					).status,
					415,
				);
				assert.equal(
					(await send(endpoint, "POST", { "content-type": "application/json" }))
						.status,
					403,
				);
			}
			assert.equal((await send("profile/emails")).status, 404);
			assert.equal(
				(
					await send("profile/emails", "GET", {
						...json,
						"sec-fetch-site": "cross-site",
					})
				).status,
				403,
			);
			assert.equal(
				(
					await send("profile/emails", "GET", {
						...json,
						origin: "https://other.example",
					})
				).status,
				403,
			);
			assert.equal((await send("session-tasks/unlisted")).status, 404);
			assert.equal(network.mock.callCount(), 0);
		},
	);
	test(
		name +
			" preserves scoped pending and reverification cookies and limits the one-time MFA response",
		async (t) => {
			const observed: string[] = [];
			t.mock.method(
				globalThis,
				"fetch",
				async (url: URL, init: RequestInit) => {
					const endpoint = new URL(url).pathname.split("/auth/")[1]!;
					const headers = new Headers(init.headers);
					assert.equal(headers.get("origin"), origin);
					assert.equal(
						headers.get("cookie"),
						prefix + "session_task=fixture; " + prefix + "reverified=recent",
					);
					assert.equal(init.cache, "no-store");
					observed.push(endpoint);
					const body =
						endpoint === "session-tasks/start-mfa"
							? enrolled
							: {
									accepted: true,
									nested: {
										totpURI: enrolled.totpURI,
										backupCodes: enrolled.backupCodes,
										code: "123456",
										primaryCode: "345678",
										proof: "private",
										password: "private",
										privateMetadata: {},
										sessionToken: "private",
										token: "private",
										jwt: "private",
										secret: "private",
									},
								};
					const result = Response.json({
						...body,
						token: "private",
						password: "private",
					});
					for (const cookie of [
						prefix + "session_task=fixture",
						prefix + "reverified=recent",
						"allauth_project_other.session_task=other",
					])
						result.headers.append(
							"set-cookie",
							cookie + "; Domain=allauth.co; Path=/auth",
						);
					return result;
				},
			);
			for (const route of [...routes, "profile/emails"]) {
				const response = await send(
					route,
					route === "profile/emails" ? "GET" : "POST",
					{
						...json,
						cookie:
							prefix +
							"session_task=fixture; allauth_project_other.session_task=other; " +
							prefix +
							"reverified=recent",
					},
				);
				assert.equal(response.status, 200);
				assert.equal(response.headers.get("cache-control"), "no-store");
				assert.equal(response.headers.getSetCookie().length, 2);
				for (const cookie of response.headers.getSetCookie()) {
					assert.match(cookie, /; Path=\/; HttpOnly; Secure$/);
					assert.doesNotMatch(cookie, /other|Domain=/);
				}
				assert.deepEqual(
					await response.json(),
					route === "session-tasks/start-mfa"
						? enrolled
						: { accepted: true, nested: {} },
				);
			}
			assert.deepEqual(observed, [...routes, "profile/emails"]);
		},
	);
	test(
		name +
			" translates only local task continuations and preserves meaningful errors",
		async (t) => {
			let response = () =>
				new Response(null, {
					status: 302,
					headers: {
						location:
							origin + "/sign-in?challenge=session-task&callbackUrl=%2Faccount",
					},
				});
			t.mock.method(globalThis, "fetch", async () => response());
			assert.deepEqual(await (await send("sign-in/email")).json(), {
				sessionTaskRedirect: true,
			});
			assert.equal(
				(await send("sign-in/email", "POST", { ...json, accept: "text/html" }))
					.status,
				302,
			);
			response = () =>
				new Response(null, {
					status: 302,
					headers: {
						location: "https://other.example/sign-in?challenge=session-task",
					},
				});
			assert.equal((await send("sign-in/email")).status, 302);
			response = () =>
				Response.json({ ...enrolled, totpURI: "https://other.example" });
			assert.equal((await send("session-tasks/start-mfa")).status, 502);
			response = () => new Response("unexpected text");
			assert.equal((await send("session-tasks/status")).status, 502);
			response = () =>
				Response.json(
					{ code: "SESSION_TASK_EXPIRED", backupCodes: ["sensitive"] },
					{ status: 401 },
				);
			const result = await send("session-tasks/start-mfa");
			assert.equal(result.status, 401);
			assert.deepEqual(await result.json(), { code: "SESSION_TASK_EXPIRED" });
		},
	);
}

for (const family of ["React", "JavaScript"] as const) {
	test(
		family +
			" enters pending sign-in once, completes MFA and uses cookie-only profile and device operations",
		async (t) => {
			const prior = Object.getOwnPropertyDescriptor(globalThis, "window");
			const redirects: string[] = [];
			const changes: string[] = [];
			const entries: string[] = [];
			const onPending = (step?: string) => entries.push(step ?? "unknown");
			Object.defineProperty(globalThis, "window", {
				configurable: true,
				value: {
					location: { origin, assign: (url: string) => redirects.push(url) },
					localStorage: { setItem: (key: string) => changes.push(key) },
				},
			});
			t.after(() => {
				if (prior) Object.defineProperty(globalThis, "window", prior);
				else Reflect.deleteProperty(globalThis, "window");
			});
			const client =
				family === "React"
					? reactClient(
							"/api/allauth",
							() => assert.fail("unexpected MFA"),
							onPending,
						)
					: jsClient({ onSessionTaskRedirect: onPending });
			const requests: { path: string; body: unknown }[] = [];
			const queue: [string, unknown, object, number?][] = [
				[
					"sign-in/email",
					{ email: contacts.primary, password: "example" },
					{ ...task, redirect: true, url: "/skip" },
				],
				["session-tasks/status", {}, pending],
				["session-tasks/status", { offset: 50 }, pending],
				["session-tasks/select-organization", { organizationId: "org" }, mfa],
				["session-tasks/start-mfa", { password: "example" }, enrolled],
				["session-tasks/verify-mfa", { code: "123456" }, completed],
				["session-tasks/cancel", {}, { cancelled: true }],
				["session-tasks/status", {}, { code: "SESSION_TASK_EXPIRED" }, 401],
				["profile/emails", null, contacts],
				[
					"profile/emails/request",
					{ action: "add", email: "next@example.test" },
					{ requestId: "request" },
				],
				[
					"profile/emails/request",
					{ action: "remove", id: "other" },
					{ requestId: "request" },
				],
				[
					"profile/emails/request",
					{ action: "promote", id: "other" },
					{ requestId: "request" },
				],
				[
					"profile/emails/verify",
					{ requestId: "request", code: "123456", primaryCode: "234567" },
					contacts,
				],
				["session/devices", { offset: 50 }, devices],
				[
					"session/forget-device",
					{ id: "browser", kind: "mfa" },
					{ code: "REVERIFICATION_REQUIRED" },
					403,
				],
				[
					"session/reverify",
					{ password: "example", code: "345678" },
					{ verified: true, expiresAt: "2026-01-01T00:00:00Z" },
				],
				["session/forget-device", { all: true }, { forgotten: 1 }],
			];
			t.mock.method(
				globalThis,
				"fetch",
				async (input: string, init: RequestInit) => {
					const [, , body, status = 200] = queue[requests.length]!;
					assert.equal(init.credentials, "same-origin");
					assert.equal(init.cache, "no-store");
					assert.equal(init.redirect, "error");
					assert.equal(init.method, init.body ? "POST" : "GET");
					assert.equal(new Headers(init.headers).has("authorization"), false);
					requests.push({
						path: input,
						body: init.body ? JSON.parse(String(init.body)) : null,
					});
					return Response.json(body, { status });
				},
			);
			assert.equal(
				(
					await client.signIn.email({
						email: contacts.primary,
						password: "example",
					})
				).data?.sessionTaskRedirect,
				true,
			);
			assert.deepEqual(await client.sessionTasks.status(), {
				data: pending,
				error: null,
			});
			await client.sessionTasks.status({ offset: 50 });
			assert.deepEqual(
				(
					await client.sessionTasks.selectOrganization({
						organizationId: "org",
					})
				).data,
				mfa,
			);
			assert.deepEqual(
				(await client.sessionTasks.startMfa({ password: "example" })).data,
				enrolled,
			);
			assert.deepEqual(entries, ["select-organization"]);
			assert.deepEqual(redirects, []);
			assert.equal(changes.length, 1);
			assert.deepEqual(
				(await client.sessionTasks.verifyMfa({ code: "123456" })).data,
				completed,
			);
			assert.equal(changes.length, 2);
			assert.equal((await client.sessionTasks.cancel()).data?.cancelled, true);
			assert.equal(
				(await client.sessionTasks.status()).error?.code,
				"SESSION_TASK_EXPIRED",
			);
			assert.equal((await client.profileEmails.list()).data?.canPromote, true);
			assert.equal(
				(
					await client.profileEmails.request({
						action: "add",
						email: "next@example.test",
					})
				).data?.requestId,
				"request",
			);
			await client.profileEmails.request({ action: "remove", id: "other" });
			await client.profileEmails.request({ action: "promote", id: "other" });
			assert.deepEqual(
				(
					await client.profileEmails.verify({
						requestId: "request",
						code: "123456",
						primaryCode: "234567",
					})
				).data,
				contacts,
			);
			assert.equal(changes.length, 3);
			assert.deepEqual(
				(await client.sessionSecurity.devices({ offset: 50 })).data,
				devices,
			);
			assert.equal(
				(
					await client.sessionSecurity.forgetDevice({
						id: "browser",
						kind: "mfa",
					})
				).error?.code,
				"REVERIFICATION_REQUIRED",
			);
			assert.equal(
				(
					await client.sessionSecurity.reverify({
						password: "example",
						code: "345678",
					})
				).data?.verified,
				true,
			);
			assert.equal(
				(await client.sessionSecurity.forgetDevice({ all: true })).data
					?.forgotten,
				1,
			);
			assert.deepEqual(
				requests,
				queue.map(([path, body]) => ({
					path: origin + "/api/allauth/" + path,
					body,
				})),
			);
		},
	);
}

test("older projects keep secondary addresses hidden and server-side markup contains no setup secrets", () => {
	const capabilities = {
		emailPassword: true,
		google: false,
		twoFactor: true,
		organizations: true,
	};
	assert.equal(
		publicSDKConfiguration(capabilities).capabilities.profileEmails,
		undefined,
	);
	assert.equal(
		publicSDKConfiguration({ ...capabilities, profileEmails: true })
			.capabilities.profileEmails,
		true,
	);
	assert.throws(() =>
		publicSDKConfiguration({ ...capabilities, profileEmails: "true" }),
	);
	const render = (
		component:
			| typeof SessionTasks
			| typeof TrustedDevices
			| typeof ProfileEmails,
	) =>
		renderToStaticMarkup(
			createElement(AllAuthProvider, {
				capabilities,
				children: createElement(component),
			}),
		);
	assert.match(render(SessionTasks), /Complete sign-in/);
	assert.doesNotMatch(render(SessionTasks), /otpauth|backup codes/i);
	assert.equal(render(ProfileEmails), "");
	assert.equal(render(TrustedDevices), "");
});

test("SMS second factor disables SMS-only sign-in and preserves phone registration", () => {
	const settings = {
		emailPassword: true,
		google: false,
		organizations: true,
		twoFactor: true,
		sms: true,
	};
	const config = publicSDKConfiguration({
		...settings,
		smsSecondFactor: true,
		phoneSignUp: true,
	}).capabilities;
	assert.equal(config.sms, undefined);
	assert.equal(config.smsSecondFactor, true);
	assert.equal(config.phoneSignUp, true);
	assert.equal(publicSDKConfiguration(settings).capabilities.sms, true);
	assert.equal(
		publicSDKConfiguration(settings).capabilities.phoneSignUp,
		undefined,
	);
	assert.throws(() =>
		publicSDKConfiguration({ ...settings, phoneSignUp: "true" }),
	);
	assert.throws(() =>
		publicSDKConfiguration({ ...settings, smsSecondFactor: 1 }),
	);
});

for (const family of ["React", "JavaScript"] as const) {
	test(
		family +
			" uses separate SMS and email proofs and continues a second factor before organisation selection",
		async (t) => {
			const prior = Object.getOwnPropertyDescriptor(globalThis, "window");
			Object.defineProperty(globalThis, "window", {
				configurable: true,
				value: { location: { origin } },
			});
			t.after(() => {
				if (prior) Object.defineProperty(globalThis, "window", prior);
				else Reflect.deleteProperty(globalThis, "window");
			});
			const entries: string[] = [];
			const onPending = (task?: string) => entries.push(task ?? "unknown");
			const client =
				family === "React"
					? reactClient(
							"/api/allauth",
							() => assert.fail("unexpected TOTP"),
							onPending,
						)
					: jsClient({ onSessionTaskRedirect: onPending });
			const sms = {
				sessionTaskRedirect: true,
				task: "verify-sms",
				suffix: "1234",
			};
			const phone = "+61400001234";
			const proof = { id: "intent", code: "123456" };
			const message = {
				email: "fixture@example.test",
				type: "sign-in",
			} as const;
			const signup = {
				id: proof.id,
				email: message.email,
				name: "Fixture",
				otp: "654321",
			};
			const requests: [string, unknown, string | null][] = [];
			const replies = [
				{ phoneSignUp: true, smsSecondFactor: true },
				{ id: proof.id },
				{ verified: true },
				{ success: true },
				sms,
				sms,
				{ id: "second" },
				pending,
				mfa,
				completed,
				{ ...sms, suffix: phone },
			];
			t.mock.method(
				globalThis,
				"fetch",
				async (url: string, init: RequestInit) => {
					requests.push([
						new URL(url).pathname.slice("/api/allauth/".length),
						JSON.parse(String(init.body)),
						new Headers(init.headers).get("x-allauth-challenge"),
					]);
					return Response.json(replies.shift());
				},
			);
			assert.equal((await client.phone.status()).data?.phoneSignUp, true);
			const challenge = (token: string) => ({
				headers: { "x-allauth-challenge": token },
			});
			assert.equal(
				(
					await client.phone.sendCode(
						{ phone, purpose: "sign-up" },
						challenge("sms"),
					)
				).data?.id,
				proof.id,
			);
			assert.equal(
				(await client.phone.confirmSignUp(proof)).data?.verified,
				true,
			);
			assert.equal(
				(await client.emailOtp.sendVerificationOtp(message)).data?.success,
				true,
			);
			assert.equal(
				(await client.signUp.phone(signup, challenge("registration"))).data
					?.sessionTaskRedirect,
				true,
			);
			assert.deepEqual((await client.sessionTasks.status()).data, sms);
			assert.equal(
				(
					await client.phone.sendCode(
						{ phone, purpose: "second-factor" },
						challenge("second"),
					)
				).data?.id,
				"second",
			);
			const factor = { ...proof, id: "second" };
			for (const expected of [pending, mfa, completed])
				assert.deepEqual(
					(await client.sessionTasks.verifySms(factor)).data,
					expected,
				);
			assert.equal(
				(await client.sessionTasks.status()).error?.code,
				"INVALID_RESPONSE",
			);
			assert.deepEqual(entries, ["verify-sms"]);
			assert.deepEqual(requests, [
				["phone-number/status", {}, null],
				["phone-number/send-otp", { phone, purpose: "sign-up" }, "sms"],
				["phone-number/confirm-sign-up", proof, null],
				["email-otp/send-verification-otp", message, null],
				["sign-up/phone-number", signup, "registration"],
				["session-tasks/status", {}, null],
				[
					"phone-number/send-otp",
					{ phone, purpose: "second-factor" },
					"second",
				],
				["session-tasks/verify-sms", factor, null],
				["session-tasks/verify-sms", factor, null],
				["session-tasks/verify-sms", factor, null],
				["session-tasks/status", {}, null],
			]);
		},
	);
}
