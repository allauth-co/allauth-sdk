// sdk/helpers.ts
/** A browser proxy path must never target another origin or escape its route. */
function proxyBasePath(value = "/api/allauth") {
	if (!/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\/?$/.test(value)) throw new Error("AllAuth basePath must be a same-origin API path.");
	return value.replace(/\/$/, "");
}
/** Redirects stay within the embedding app, including after an OAuth callback. */
function appPath(value = "/") {
	if (!value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020]/.test(value)) throw new Error("AllAuth navigation URLs must be paths within your app.");
	const parsed = new URL(value, "https://allauth.invalid");
	if (parsed.origin !== "https://allauth.invalid") throw new Error("AllAuth navigation URLs must stay within your app.");
	return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
// sdk/proxy-transport.ts
const encoder$3 = new TextEncoder();
const hex$1 = (buffer) => Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
/** Digest exact bytes using the same encoding as the project and broker verifiers. */
async function sha256Hex(bytes) {
	return hex$1(await crypto.subtle.digest("SHA-256", bytes));
}
/** Match strict decimal IPv4 or an unbracketed IPv6 literal, including a scoped host address. */
function isProxyIP(value) {
	if (typeof value !== "string") return false;
	if (!value.includes(":")) {
		const parts = value.split(".");
		return parts.length === 4 && parts.every((part) => /^(?:0|[1-9]\d{0,2})$/.test(part) && Number(part) <= 255);
	}
	const [literal, scope, extra] = value.split("%");
	if (!literal?.includes(":") || !/^[A-Fa-f0-9:.]+$/.test(literal) || extra !== void 0 || scope !== void 0 && !/^[A-Za-z0-9.:-]+$/.test(scope)) return false;
	if (literal.includes(".")) {
		if (!isProxyIP(literal.slice(literal.lastIndexOf(":") + 1))) return false;
	}
	try {
		return new URL(`https://[${literal}]/`).hostname.startsWith("[");
	} catch {
		return false;
	}
}
/** Sign the exact origin, request target and transmitted bytes on all server runtimes. */
async function signProxyRequest(headers, secret, target, method, origin, ip, bytes) {
	if (ip && !isProxyIP(ip)) throw new Error("Invalid hosting provider address");
	const timestamp = String(Math.floor(Date.now() / 1e3));
	const key = await crypto.subtle.importKey("raw", encoder$3.encode(secret), {
		name: "HMAC",
		hash: "SHA-256"
	}, false, ["sign"]);
	const message = [
		timestamp,
		method,
		target.pathname + target.search,
		origin,
		ip,
		await sha256Hex(bytes)
	].join("\n");
	const signature = await crypto.subtle.sign("HMAC", key, encoder$3.encode(message));
	headers.set("allauth-proxy-timestamp", timestamp);
	headers.set("allauth-proxy-origin", origin);
	headers.set("allauth-proxy-ip", ip);
	headers.set("allauth-proxy-signature", hex$1(signature));
}
/** Fetch and Workers expose repeated Set-Cookie fields through different native APIs. */
function responseCookies(headers) {
	if (!headers.has("set-cookie")) return [];
	const worker = headers;
	const cookies = headers.getSetCookie?.() ?? worker.getAll?.("Set-Cookie");
	if (!cookies) throw new Error("This runtime cannot read separate Set-Cookie fields.");
	return cookies;
}
// sdk/broker-two-factor-server.ts
/** Server-only browser binding and ticket cookies; central AllAuth cookies never enter the app. */
function createBrokerTwoFactorRoutes(project, app, remote, configuration) {
	const signIn = new URL(appPath(configuration.signInUrl), app.origin);
	if (signIn.search || signIn.hash || signIn.pathname.startsWith("/api/")) throw new Error("Use a local sign-in page without query parameters for brokerTwoFactor.signInUrl.");
	const prefix = `${app.protocol === "https:" ? "__Secure-" : ""}allauth_project_${project}.`;
	const attributes = `; Path=/; HttpOnly; SameSite=Lax${app.protocol === "https:" ? "; Secure" : ""}`;
	const opaque = /^[a-f0-9]{64}$/;
	const cookieValue = (request, name) => {
		const matches = (request.headers.get("cookie") || "").split(";").map((value) => value.trim()).filter((value) => value.startsWith(`${prefix}${name}=`));
		return matches.length === 1 ? matches[0].slice(`${prefix}${name}=`.length) : void 0;
	};
	return {
		accept(request) {
			const query = new URL(request.url).searchParams;
			const ticket = query.get("ticket") || "";
			const binding = cookieValue(request, "broker_mfa_binding") || "";
			if (request.method !== "GET" || query.getAll("ticket").length !== 1 || !opaque.test(ticket) || !opaque.test(binding)) return Response.json({ error: { message: "This sign-in has expired. Start again." } }, {
				status: 400,
				headers: {
					"cache-control": "no-store",
					"referrer-policy": "no-referrer"
				}
			});
			const destination = new URL(signIn);
			destination.searchParams.set("challenge", "broker-two-factor");
			return new Response(null, {
				status: 303,
				headers: {
					location: destination.href,
					"set-cookie": `${prefix}broker_mfa_ticket=${ticket}; Max-Age=300${attributes}`,
					"cache-control": "no-store",
					pragma: "no-cache",
					"referrer-policy": "no-referrer"
				}
			});
		},
		async decorate(endpoint, data, headers) {
			if (endpoint !== "sign-in/social" || !data || typeof data !== "object" || !("url" in data) || typeof data.url !== "string") return data;
			const destination = new URL(data.url, remote.origin);
			if (destination.origin !== remote.origin || destination.pathname !== "/api/auth/oauth2/authorize") return data;
			if (new URL(destination.searchParams.get("redirect_uri") || "/", remote.origin).href !== `${app.origin}/api/allauth/callback/allauth`) return data;
			const binding = Array.from(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
			destination.searchParams.set("allauth_mfa", "app-v1");
			destination.searchParams.set("allauth_mfa_binding", await sha256Hex(new TextEncoder().encode(binding)));
			headers.append("set-cookie", `${prefix}broker_mfa_binding=${binding}; Max-Age=600${attributes}`);
			headers.append("set-cookie", `${prefix}broker_mfa_ticket=; Max-Age=0${attributes}`);
			return {
				...data,
				url: destination.href
			};
		},
		clear(headers) {
			for (const name of ["broker_mfa_ticket", "broker_mfa_binding"]) headers.append("set-cookie", `${prefix}${name}=; Max-Age=0${attributes}`);
		},
		completion(data, headers) {
			if (!data || typeof data !== "object" || !("url" in data) || typeof data.url !== "string") throw new Error("Missing broker completion.");
			const destination = new URL(data.url);
			if (destination.origin !== remote.origin || destination.pathname !== "/api/broker-two-factor/complete" || destination.username || destination.password || destination.hash || destination.searchParams.getAll("receipt").length !== 1 || [...destination.searchParams.keys()].some((key) => key !== "receipt") || !opaque.test(destination.searchParams.get("receipt") || "")) throw new Error("Invalid broker completion.");
			this.clear(headers);
			return { url: destination.href };
		}
	};
}
// sdk/oauth-popup.ts
/** A static completion page for both proxy and hosted flows. No credentials or scripts. */
function popupCompletion() {
	return new Response("Return to your original window to continue.", { headers: {
		"content-type": "text/plain; charset=utf-8",
		"cache-control": "no-store",
		"content-security-policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
		"referrer-policy": "no-referrer",
		"x-content-type-options": "nosniff"
	} });
}
// sdk/satellite-server.ts
const path = "/api/allauth/satellite/";
const token = /^[a-f0-9]{64}$/;
const encoder$2 = new TextEncoder();
const hex = (bytes) => Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
const origin$1 = (value) => {
	const url = new URL(value);
	if (url.protocol !== "https:" || url.origin !== value || value.includes("*")) throw new TypeError("Use exact HTTPS satellite origins.");
	return value;
};
function reply(status, location) {
	const headers = new Headers({
		"cache-control": "no-store",
		"referrer-policy": "no-referrer",
		"content-security-policy": "default-src 'none'; frame-ancestors 'none'",
		"x-frame-options": "DENY"
	});
	if (location) headers.set("location", location);
	return new Response(null, {
		status,
		headers
	});
}
function cookie(request, name) {
	const matches = (request.headers.get("cookie") ?? "").split(";").map((x) => x.trim()).filter((x) => x.startsWith(name + "="));
	return matches.length === 1 ? matches[0].slice(name.length + 1) : matches.length ? null : void 0;
}
/** Bind the initiating browser to both endpoints without putting its session or verifier in a URL. */
function createSatelliteRoutes(app, project, proxySecret, options, exchange, cookies) {
	const primary = origin$1(options.primaryOrigin);
	const targets = new Set(options.satelliteOrigins.map(origin$1));
	const here = app.origin;
	const destination = new URL(options.returnPath ?? "/", here);
	if (!targets.size || targets.size > 10 || targets.has(primary) || here !== primary && !targets.has(here) || destination.origin !== here || destination.username || destination.password || destination.pathname.startsWith(path) || destination.href !== here + (options.returnPath ?? "/")) throw new TypeError("Check the primary, satellite origins and fixed local return path.");
	const stateName = "__Host-allauth-" + project + "-satellite";
	const sessionName = "__Secure-allauth_project_" + project + ".session_token";
	const signingKey = crypto.subtle.importKey("raw", encoder$2.encode(proxySecret), {
		name: "HMAC",
		hash: "SHA-256"
	}, false, ["sign", "verify"]);
	const message = (target, time, challenge) => encoder$2.encode(JSON.stringify([
		"allauth-satellite-v1",
		project,
		primary,
		target,
		time,
		challenge
	]));
	const stateCookie = (value) => stateName + "=" + value + "; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=" + (value ? 90 : 0);
	return async (request, endpoint) => {
		const url = new URL(request.url);
		if (url.origin !== here || url.search || url.hash || url.pathname !== "/api/allauth/" + endpoint || request.headers.has("authorization") || !["", "document"].includes(request.headers.get("sec-fetch-dest") ?? "")) return reply(403);
		const session = cookie(request, sessionName);
		const [, route, ...params] = endpoint.split("/");
		if (route === "start" && here !== primary && request.method === "POST" && !params.length) {
			if (request.headers.get("origin") !== here || session !== void 0) return reply(403);
			const verifier = hex(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(32)));
			const challenge = await sha256Hex(encoder$2.encode(verifier));
			const time = String(Date.now());
			const mac = hex(new Uint8Array(await crypto.subtle.sign("HMAC", await signingKey, message(here, time, challenge))));
			const result = reply(303, primary + "/api/allauth/satellite/authorize/" + [
				await sha256Hex(encoder$2.encode(here)),
				time,
				challenge,
				mac
			].join("/"));
			result.headers.append("set-cookie", stateCookie(verifier));
			return result;
		}
		if (request.method !== "GET") return reply(403);
		if (route === "authorize" && here === primary && session && params.length === 4) {
			const [id, time, challenge, mac] = params;
			if (!id || !time || !challenge || !mac || !token.test(id) || !token.test(challenge) || !token.test(mac) || !/^\d{13}$/.test(time) || Math.abs(Date.now() - Number(time)) > 6e4) return reply(403);
			for (const target of targets) {
				if (await sha256Hex(encoder$2.encode(target)) !== id) continue;
				const signature = Uint8Array.from(mac.match(/../g), (n) => Number.parseInt(n, 16));
				if (!await crypto.subtle.verify("HMAC", await signingKey, signature, message(target, time, challenge))) return reply(403);
				const response = await exchange(request, {
					action: "issue",
					target,
					challenge
				}, sessionName + "=" + session);
				if (!response.ok) return reply(403);
				const data = await response.json();
				if (!data || typeof data !== "object" || !("code" in data) || typeof data.code !== "string" || !token.test(data.code)) return reply(403);
				return reply(303, target + "/api/allauth/satellite/complete/" + data.code);
			}
		}
		if (route === "complete" && here !== primary && session === void 0 && params.length === 1) {
			const verifier = cookie(request, stateName);
			const code = params[0];
			if (!verifier || !token.test(verifier) || !code || !token.test(code)) return reply(403);
			const response = await exchange(request, {
				action: "redeem",
				code,
				verifier
			}, "");
			if (!response.ok) return reply(403);
			const issued = cookies(response).filter((value) => value.startsWith(sessionName + "=") || value.startsWith("__Secure-allauth_project_" + project + ".dont_remember="));
			if (issued.filter((c) => c.startsWith(sessionName + "=") && !c.startsWith(sessionName + "=;")).length !== 1 || issued.some((c) => !(/;\s*HttpOnly(?:;|$)/i.test(c) && /;\s*Secure(?:;|$)/i.test(c)))) return reply(403);
			const result = reply(303, destination.href);
			result.headers.append("set-cookie", stateCookie(""));
			for (const c of issued) result.headers.append("set-cookie", c);
			return result;
		}
		return reply(403);
	};
}
// sdk/support-server.ts
const encoder$1 = new TextEncoder();
const decoder = new TextDecoder();
const opaque = /^[A-Za-z0-9_-]{43}$/;
const object$1 = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (value) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (letter) => letter.charCodeAt(0));
const digest = async (value) => b64(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder$1.encode(value))));
const random = () => b64(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(32)));
function pairs(cookies) {
	return cookies.split(";").map((part) => part.trim()).filter(Boolean).map((part) => {
		const index = part.indexOf("=");
		return [part.slice(0, index), part.slice(index + 1)];
	});
}
/** Server-only state, PKCE and restoration; no session credential is exposed to browser JavaScript. */
function createSupportRoutes(options) {
	const { app, remote, project, configuration, upstream } = options;
	const basePath = configuration.basePath || "/api/allauth";
	if (!/^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(basePath)) throw new Error("Use the exact local AllAuth proxy path for support access.");
	const landing = configuration.afterStartUrl || "/";
	const landingURL = new URL(landing, app);
	if (!landing.startsWith("/") || landing.startsWith("//") || /[\\\x00-\x20]/.test(landing) || landingURL.origin !== app.origin || landingURL.pathname.startsWith(basePath) || landingURL.pathname.startsWith("/api/") || landingURL.pathname.startsWith("//")) throw new Error("Use a local application page after support starts.");
	const callbackUrl = `${app.origin}${basePath}/support/callback`;
	const applicationReturn = configuration.applicationReturnUrl;
	if (applicationReturn) {
		const target = new URL(applicationReturn);
		if (applicationReturn !== `${target.origin}${target.pathname}` || !/^\/admin(?:\/[a-zA-Z0-9_-]+)*$/.test(target.pathname) || target.origin === app.origin || target.protocol !== "https:" && !(target.protocol === "http:" && [
			"localhost",
			"127.0.0.1",
			"[::1]"
		].includes(target.hostname))) throw new Error("Use the exact separate main-app administrator return URL.");
	}
	const applicationDetails = (value) => {
		if (value.actorKind !== "application") return {};
		if (value.applicationReturnURL !== applicationReturn || !applicationReturn || typeof value.actorSessionId !== "string" || typeof value.applicationAuditId !== "string" || !object$1(value.context) || ![
			"user",
			"company",
			"practice"
		].includes(String(value.context.kind)) || typeof value.context.id !== "string") throw new Error("Application support binding could not be verified.");
		return {
			actorKind: "application",
			actorSessionId: value.actorSessionId,
			applicationAuditId: value.applicationAuditId,
			context: {
				kind: String(value.context.kind),
				id: value.context.id
			},
			applicationReturnURL: applicationReturn
		};
	};
	const prefix = `allauth_project_${project}.`;
	const cookiePrefix = `${app.protocol === "https:" ? "__Host-" : ""}allauth_support_${project}.`;
	const nativePrefix = `${app.protocol === "https:" ? "__Secure-" : ""}${prefix}`;
	const binding = `${app.origin}\n${project}\n${basePath}`;
	const key = crypto.subtle.digest("SHA-256", encoder$1.encode(`allauth-support-v1\n${options.proxySecret}\n${binding}`)).then((bytes) => crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]));
	const headers = () => new Headers({
		"cache-control": "no-store",
		pragma: "no-cache",
		"referrer-policy": "no-referrer",
		"x-content-type-options": "nosniff"
	});
	const attributes = `; Path=/; HttpOnly; SameSite=Lax${app.protocol === "https:" ? "; Secure" : ""}`;
	const clear = (name) => `${name}=; Max-Age=0${attributes}`;
	const cookieValue = (request, name) => {
		const values = pairs(request.headers.get("cookie") || "").filter(([key]) => key === name);
		return values.length === 1 ? values[0][1] : null;
	};
	const nativeCookies = (request) => pairs(request.headers.get("cookie") || "").filter(([name]) => name === `${nativePrefix}session_token` || name === `${nativePrefix}dont_remember`).map(([name, value]) => `${name}=${value}`).sort().join("; ");
	const clearNative = (request, output) => {
		for (const [name] of pairs(request.headers.get("cookie") || "")) if (name.replace(/^__Secure-/, "").startsWith(prefix)) output.append("set-cookie", clear(name));
	};
	const encrypt = async (purpose, value, ttl, persistent = true) => {
		const iv = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(12));
		const ciphertext = new Uint8Array(await crypto.subtle.encrypt({
			name: "AES-GCM",
			iv,
			additionalData: encoder$1.encode(`${binding}\n${purpose}`)
		}, await key, encoder$1.encode(JSON.stringify({
			value,
			expiresAt: Date.now() + ttl * 1e3
		}))));
		const encoded = `${b64(iv)}.${b64(ciphertext)}`;
		if (encoded.length > 3800) throw new Error("The existing session cannot be safely preserved.");
		return `${cookiePrefix}${purpose}=${encoded}${persistent ? `; Max-Age=${ttl}` : ""}${attributes}`;
	};
	const decrypt = async (request, purpose) => {
		const encoded = cookieValue(request, `${cookiePrefix}${purpose}`);
		if (!encoded || encoded.length > 3800) return null;
		try {
			const parts = encoded.split(".");
			if (parts.length !== 2) return null;
			const plaintext = await crypto.subtle.decrypt({
				name: "AES-GCM",
				iv: unb64(parts[0]),
				additionalData: encoder$1.encode(`${binding}\n${purpose}`)
			}, await key, unb64(parts[1]));
			const result = JSON.parse(decoder.decode(plaintext));
			return object$1(result) && typeof result.expiresAt === "number" && result.expiresAt > Date.now() ? result.value : null;
		} catch {
			return null;
		}
	};
	const ordinary = (value) => value === null || object$1(value) && typeof value.id === "string" && typeof value.expiresAt === "number" && typeof value.cookies === "string";
	const restore = async (request) => {
		const value = await decrypt(request, "restore");
		return object$1(value) && ordinary(value.original) && typeof value.supportId === "string" && typeof value.consoleReturnURL === "string" ? value : null;
	};
	const session = async (request, cookies = nativeCookies(request)) => {
		if (!cookies.includes("session_token=")) return null;
		const response = await upstream(request, "get-session?disableCookieCache=true&disableRefresh=true", "GET", void 0, cookies);
		if (!response.ok) throw new Error("The current sign-in could not be checked.");
		const result = await response.json();
		if (result === null) return null;
		if (!object$1(result) || !object$1(result.session) || typeof result.session.id !== "string" || typeof result.session.expiresAt !== "string" || !object$1(result.user) || typeof result.user.id !== "string") throw new Error("The current sign-in could not be checked.");
		if (!Number.isFinite(Date.parse(result.session.expiresAt))) throw new Error("The current sign-in expiry could not be checked.");
		if (new Date(result.session.expiresAt).getTime() <= Date.now() || result.user.banned === true) return null;
		return result;
	};
	const fallback = `${remote.origin}/admin/users?project=${encodeURIComponent(project)}`;
	const safeReturn = (value) => {
		if (typeof value !== "string") return fallback;
		try {
			const url = new URL(value);
			return url.origin === remote.origin && url.pathname === "/admin/users" && url.searchParams.get("project") === project ? url.href : fallback;
		} catch {
			return fallback;
		}
	};
	return async (request, endpoint) => {
		const output = headers();
		const failure = (message, status) => Response.json({ error: { message } }, {
			status,
			headers: output
		});
		const url = new URL(request.url);
		if (url.origin !== app.origin || url.pathname !== `${basePath}/${endpoint}` || ![
			"support/start",
			"support/callback",
			"support/session",
			"support/stop"
		].includes(endpoint)) return failure("Support access is not available at this path.", 404);
		if (request.method !== (endpoint === "support/stop" ? "POST" : "GET")) return failure("This support operation does not accept that method.", 405);
		if (request.method === "POST" && (request.headers.get("origin") !== app.origin || request.headers.get("sec-fetch-site") === "cross-site")) return failure("A same-origin request is required.", 403);
		try {
			if (endpoint === "support/start") {
				if (!opaque.test(url.searchParams.get("launch") || "") || url.searchParams.getAll("launch").length !== 1) return failure("This support link is invalid. Start again from AllAuth.", 400);
				if (await restore(request)) return failure("End the existing support session before starting another.", 409);
				const current = await session(request);
				if (current?.session.impersonatedBy) return failure("End the existing support session before starting another.", 409);
				if (cookieValue(request, `${cookiePrefix}restore`)) output.append("set-cookie", clear(`${cookiePrefix}restore`));
				const state = random();
				const verifier = random();
				const cookies = nativeCookies(request);
				const original = current ? {
					id: current.session.id,
					expiresAt: new Date(current.session.expiresAt).getTime(),
					cookies
				} : null;
				output.append("set-cookie", await encrypt("state", {
					state,
					verifier,
					original,
					fingerprint: await digest(cookies)
				}, 120, !original?.cookies.includes("dont_remember=")));
				const authorize = new URL(`${remote.origin}/api/projects/${project}/auth/project-admin/support/authorize`);
				authorize.searchParams.set("launch", url.searchParams.get("launch"));
				authorize.searchParams.set("state", state);
				authorize.searchParams.set("codeChallenge", await digest(verifier));
				output.set("location", authorize.href);
				return new Response(null, {
					status: 302,
					headers: output
				});
			}
			if (endpoint === "support/callback") {
				output.append("set-cookie", clear(`${cookiePrefix}state`));
				const value = await decrypt(request, "state");
				if (!object$1(value) || !ordinary(value.original) || typeof value.state !== "string" || typeof value.verifier !== "string" || typeof value.fingerprint !== "string" || !opaque.test(url.searchParams.get("code") || "") || url.searchParams.getAll("code").length !== 1 || url.searchParams.getAll("state").length !== 1 || url.searchParams.get("state") !== value.state) return failure("This support link has expired or belongs to another browser. Start again from AllAuth.", 400);
				if (value.fingerprint !== await digest(nativeCookies(request)) || cookieValue(request, `${cookiePrefix}restore`)) return failure("Your sign-in changed. Start again from AllAuth.", 409);
				const exchanged = await upstream(request, "sdk/support/exchange", "POST", {
					code: url.searchParams.get("code"),
					state: value.state,
					codeVerifier: value.verifier,
					callbackUrl
				}, "");
				if (!exchanged.ok) return failure("Support access could not be started. Start a new support session from AllAuth.", exchanged.status >= 500 ? 502 : 400);
				const data = await exchanged.json();
				const cookies = options.cookies(exchanged);
				if (!object$1(data) || !object$1(data.session) || typeof data.session.id !== "string" || !cookies.some((cookie) => cookie.startsWith(`${nativePrefix}session_token=`)) || !cookies.some((cookie) => cookie.startsWith(`${nativePrefix}dont_remember=`))) return failure("Support access could not be verified. Your original sign-in is unchanged.", 502);
				const backup = await encrypt("restore", {
					original: value.original,
					supportId: data.session.id,
					consoleReturnURL: safeReturn(data.consoleReturnURL),
					...applicationDetails(data)
				}, 1200, !value.original?.cookies.includes("dont_remember="));
				clearNative(request, output);
				for (const cookie of cookies) output.append("set-cookie", cookie);
				output.append("set-cookie", backup);
				output.set("location", landingURL.href);
				return new Response(null, {
					status: 303,
					headers: output
				});
			}
			const backup = await restore(request);
			if (endpoint === "support/session") {
				const upstreamResponse = await upstream(request, "sdk/support/session", "GET");
				if (!upstreamResponse.ok) return failure("Support session status could not be checked.", 502);
				const data = await upstreamResponse.json();
				if (data !== null && (!object$1(data) || !object$1(data.session) || typeof data.session.id !== "string" || typeof data.session.expiresAt !== "string" || !Number.isFinite(Date.parse(data.session.expiresAt)) || !object$1(data.user) || typeof data.user.id !== "string" || typeof data.user.email !== "string" || !object$1(data.actor) || typeof data.actor.id !== "string" || typeof data.actor.email !== "string")) return failure("Support session status could not be checked.", 502);
				const fields = data;
				const display = fields ? {
					session: {
						id: fields.session.id,
						expiresAt: fields.session.expiresAt
					},
					user: {
						id: fields.user.id,
						email: fields.user.email
					},
					actor: {
						id: fields.actor.id,
						email: fields.actor.email
					},
					consoleReturnURL: safeReturn(fields.consoleReturnURL),
					...applicationDetails(fields)
				} : null;
				return Response.json({
					support: display,
					canRestore: !!backup,
					expired: !!backup && data === null
				}, { headers: output });
			}
			const current = await session(request);
			if (current && (!current.session.impersonatedBy || backup && current.session.id !== backup.supportId)) {
				output.append("set-cookie", clear(`${cookiePrefix}restore`));
				output.append("set-cookie", clear(`${cookiePrefix}state`));
				return Response.json({
					success: true,
					restored: false,
					preservedCurrentSession: true,
					consoleReturnURL: backup?.consoleReturnURL || fallback,
					...backup?.applicationReturnURL === applicationReturn && applicationReturn ? { applicationReturnURL: applicationReturn } : {}
				}, { headers: output });
			}
			if (!(await upstream(request, "sdk/support/stop", "POST", {})).ok) return failure("The support session could not be ended. Please try again.", 502);
			let restored = false;
			clearNative(request, output);
			if (backup?.original && backup.original.expiresAt > Date.now()) {
				const original = await session(request, backup.original.cookies);
				if (original && !original.session.impersonatedBy && original.session.id === backup.original.id) {
					const age = Math.floor((Math.min(backup.original.expiresAt, new Date(original.session.expiresAt).getTime()) - Date.now()) / 1e3);
					if (age > 0) for (const [name, value] of pairs(backup.original.cookies)) {
						output.append("set-cookie", `${name}=${value}${backup.original.cookies.includes("dont_remember=") ? "" : `; Max-Age=${age}`}${attributes}`);
						restored = true;
					}
				}
			}
			output.append("set-cookie", clear(`${cookiePrefix}restore`));
			output.append("set-cookie", clear(`${cookiePrefix}state`));
			return Response.json({
				success: true,
				restored,
				consoleReturnURL: backup?.consoleReturnURL || fallback,
				...backup?.applicationReturnURL === applicationReturn && applicationReturn ? { applicationReturnURL: applicationReturn } : {}
			}, { headers: output });
		} catch {
			return failure("Support access is temporarily unavailable. Please try again.", 502);
		}
	};
}
// sdk/next.ts
const exactPaths = /* @__PURE__ */ new Set([
	"sdk/tenant-billing",
	"phone-number/status",
	"phone-number/send-otp",
	"phone-number/verify",
	"phone-number/remove",
	"sign-in/phone-number",
	"get-session",
	"sign-out",
	"sign-in/email",
	"sign-in/username",
	"sign-in/anonymous",
	"sign-in/social",
	"sign-in/passkey",
	"sign-in/email-otp",
	"sign-in/magic-link",
	"magic-link/verify",
	"sign-up/email",
	"is-username-available",
	"verify-email",
	"send-verification-email",
	"request-password-reset",
	"reset-password",
	"update-user",
	"change-password",
	"set-password",
	"change-email",
	"delete-user",
	"delete-user/callback",
	"delete-anonymous-user",
	"list-accounts",
	"link-social",
	"unlink-account",
	"siwe/nonce",
	"siwe/get-nonce",
	"siwe/verify",
	"email-otp/send-verification-otp",
	"email-otp/check-verification-otp",
	"email-otp/verify-email",
	"email-otp/request-password-reset",
	"email-otp/reset-password",
	"email-otp/request-email-change",
	"email-otp/change-email",
	"sdk/config",
	"sdk/avatar",
	"sdk/sessions",
	"sdk/sessions/revoke"
]);
const pluginPath = /^(?:callback\/[a-zA-Z0-9_-]+|reset-password\/[a-zA-Z0-9_-]+|two-factor\/(?:enable|disable|verify-totp|verify-backup-code|generate-backup-codes|get-totp-uri)|organization\/(?:has-permission|create-role|list-roles|get-role|update-role|delete-role|list|create|update|delete|get-full-organization|set-active|get-active-member|get-active-member-role|check-slug|invite-member|accept-invitation|reject-invitation|cancel-invitation|get-invitation|list-invitations|list-user-invitations|list-members|update-member-role|remove-member|leave|create-team|update-team|remove-team|set-active-team|list-teams|list-user-teams|add-team-member|remove-team-member|list-team-members)|passkey\/(?:generate-register-options|verify-registration|generate-authenticate-options|verify-authentication|list-user-passkeys|delete-passkey|update-passkey)|sso\/(?:sign-in|callback\/[a-zA-Z0-9_-]+))$/;
const maximumBodyBytes = 262144;
const browserPosts = /* @__PURE__ */ new Set([
	"phone-number/confirm-sign-up",
	"sign-up/phone-number",
	"session-tasks/verify-sms",
	"profile/emails/request",
	"profile/emails/verify",
	"session-tasks/status",
	"session-tasks/select-organization",
	"session-tasks/start-mfa",
	"session-tasks/verify-mfa",
	"session-tasks/cancel",
	"session/devices",
	"session/forget-device",
	"session/reverify"
]);
const privateResponseKeys = /* @__PURE__ */ new Set([
	"token",
	"sessiontoken",
	"accesstoken",
	"refreshtoken",
	"idtoken",
	"bearertoken",
	"privatemetadata",
	"authorization",
	"password",
	"passwordhash",
	"clientsecret",
	"privatekey",
	"encryptedprivatekey",
	"apikey"
]);
function appContinuation(value, app) {
	try {
		const destination = new URL(value, app.origin);
		if (destination.origin === app.origin && !destination.username && !destination.password) return destination;
	} catch {
		return;
	}
}
/** Translate native redirects for SDK requests while keeping ordinary browser links intact. */
function sdkContinuation(request, endpoint, upstream, app) {
	const location = upstream.headers.get("location");
	if (upstream.status !== 302 || request.headers.get("accept") !== "application/json" || !location) return;
	const destination = appContinuation(location, app);
	if (!destination) return;
	if (destination.pathname === "/sign-in" && destination.searchParams.getAll("challenge").join() === "session-task" && (request.method === "GET" && endpoint === "verify-email" || request.method === "POST" && [
		"sign-in/email",
		"sign-in/username",
		"sign-in/email-otp",
		"sign-in/phone-number",
		"sign-up/phone-number",
		"sign-up/email",
		"email-otp/verify-email",
		"passkey/verify-authentication",
		"passkey/verify-registration",
		"two-factor/verify-totp",
		"two-factor/verify-backup-code"
	].includes(endpoint))) return { sessionTaskRedirect: true };
	if (request.method === "POST" && (endpoint === "sign-in/email" || endpoint === "sign-in/username")) {
		if (destination.pathname === "/sign-in" && destination.searchParams.getAll("challenge").join() === "two-factor") return { twoFactorRedirect: true };
		return;
	}
	if (request.method !== "GET" || endpoint !== "verify-email") return;
	const callbacks = new URL(request.url).searchParams.getAll("callbackURL");
	if (callbacks.length !== 1 || !callbacks[0]) return;
	const callback = appContinuation(callbacks[0], app);
	if (!callback) return;
	if (destination.href === callback.href) return {
		status: true,
		user: null,
		redirect: true,
		url: destination.href
	};
	const code = destination.searchParams.getAll("error").at(-1);
	if (!code || !/^[A-Z][A-Z0-9_]*$/.test(code)) return;
	const error = new URLSearchParams({ error: code });
	const query = callback.search;
	callback.search = query ? `${query}${query.endsWith("&") ? "" : "&"}${error}` : error.toString();
	if (destination.href === callback.href) return {
		status: false,
		user: null,
		redirect: true,
		url: destination.href
	};
}
async function boundedRequestBody(request) {
	const declaredLength = request.headers.get("content-length");
	if (declaredLength !== null && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > maximumBodyBytes)) return null;
	if (!request.body) return /* @__PURE__ */ new Uint8Array();
	const reader = request.body.getReader();
	const chunks = [];
	let length = 0;
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			length += value.byteLength;
			if (length > maximumBodyBytes) {
				reader.cancel().catch(() => {});
				return null;
			}
			chunks.push(value);
		}
	} finally {
		reader.releaseLock();
	}
	const bytes = new Uint8Array(length);
	let offset = 0;
	for (const chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return bytes;
}
function browserResponse(value, depth = 0, protect = false) {
	if (depth > 64) return null;
	if (Array.isArray(value)) return value.map((entry) => browserResponse(entry, depth + 1, protect));
	if (!value || typeof value !== "object") return value;
	return Object.fromEntries(Object.entries(value).filter(([key, entry]) => !privateResponseKeys.has(key.toLowerCase().replace(/[-_]/g, "")) && (!protect || key.toLowerCase() !== "code" || typeof entry === "string" && /^[A-Z][A-Z0-9_]*$/.test(entry)) && (!protect || !/^(?:totpuri|backupcodes|otp|primarycode|secret|proof|jwt)$/i.test(key.replace(/[-_]/g, "")))).map(([key, entry]) => [key, browserResponse(entry, depth + 1, protect)]));
}
/** Match Next's parsed-query serialization without changing repeated values or their per-key order. */
function canonicalProxySearch(params) {
	const grouped = Object.create(null);
	for (const [key, value] of params) (grouped[key] ??= []).push(value);
	const canonical = new URLSearchParams();
	for (const [key, values] of Object.entries(grouped)) for (const value of values) canonical.append(key, value);
	return canonical.toString();
}
/** A same-origin proxy keeps authentication cookies on your app's domain. Never expose proxySecret to a browser. */
function createAllAuthProxy$1(options) {
	if (!/^[a-z][a-z0-9-]{1,47}$/.test(options.project) || !/^[a-f0-9]{64}$/.test(options.proxySecret)) throw new Error("Provide the project identifier and server-only AllAuth proxy secret.");
	const remote = new URL(options.allauthURL || "https://allauth.co");
	const app = new URL(options.appOrigin);
	const local = (url) => [
		"localhost",
		"127.0.0.1",
		"[::1]"
	].includes(url.hostname);
	for (const url of [remote, app]) if (url.origin !== url.href.replace(/\/$/, "") || url.username || url.password || url.protocol !== "https:" && !(url.protocol === "http:" && local(url))) throw new Error("Use exact HTTPS origins (HTTP loopback is allowed for development).");
	const prefix = `allauth_project_${options.project}.`;
	const brokerTwoFactor = options.brokerTwoFactor ? createBrokerTwoFactorRoutes(options.project, app, remote, options.brokerTwoFactor) : null;
	const cookieHeaders = (upstream) => responseCookies(upstream.headers).flatMap((cookie) => {
		if (!cookie.split("=", 1)[0]?.replace(/^__Secure-/, "").startsWith(prefix)) return [];
		let value = cookie.replace(/;\s*Domain=[^;]*/gi, "").replace(/;\s*Path=[^;]*/gi, "; Path=/");
		if (!/;\s*Path=/i.test(value)) value += "; Path=/";
		if (/\.(?:session_task|reverified|phone_signup)=/.test(value.split(";", 1)[0]) && !/;\s*HttpOnly(?:;|$)/i.test(value)) value += "; HttpOnly";
		if (app.protocol === "http:") value = value.replace(/^__Secure-/, "").replace(/;\s*Secure(?:;|$)/gi, ";");
		else if (!/;\s*Secure(?:;|$)/i.test(value)) value += "; Secure";
		return [value];
	});
	const send = async (request, endpoint, method, bytes, selectedCookies) => {
		const route = endpoint === "organization/access-keys" ? "machines/organization-keys" : "auth/" + endpoint;
		const target = new URL(`${remote.origin}/api/projects/${options.project}/${route}`);
		target.search = canonicalProxySearch(target.searchParams);
		const headers = new Headers();
		for (const name of [
			"content-type",
			"user-agent",
			"accept"
		]) {
			const value = request.headers.get(name);
			if (value) headers.set(name, value);
		}
		if (endpoint === "sign-up/email" || endpoint === "sign-up/phone-number" || endpoint === "phone-number/send-otp" || endpoint === "registration/request") {
			const challenge = request.headers.get("x-allauth-challenge");
			if (challenge && challenge.length <= 2048) headers.set("x-allauth-challenge", challenge);
		}
		const sdkVersion = request.headers.get("x-allauth-sdk-version");
		if (sdkVersion && /^\d{1,5}\.\d{1,5}\.\d{1,5}(?:-[A-Za-z0-9.-]{1,40})?$/.test(sdkVersion)) headers.set("x-allauth-sdk-version", sdkVersion);
		headers.set("origin", app.origin);
		const cookies = (selectedCookies ?? request.headers.get("cookie") ?? "").split(";").map((value) => value.trim()).filter((value) => value.split("=", 1)[0]?.replace(/^__Secure-/, "").startsWith(prefix));
		headers.set("cookie", cookies.map((cookie) => app.protocol === "http:" && remote.protocol === "https:" && !cookie.startsWith("__Secure-") ? `__Secure-${cookie}` : cookie).join("; "));
		const ip = options.getClientIP?.(request) || "";
		await signProxyRequest(headers, options.proxySecret, target, method, app.origin, ip, bytes);
		return fetch(target, {
			method,
			headers,
			body: bytes.byteLength ? bytes : void 0,
			redirect: "manual",
			cache: "no-store",
			signal: AbortSignal.timeout(15e3)
		});
	};
	const satellite = options.satellite ? createSatelliteRoutes(app, options.project, options.proxySecret, options.satellite, (request, body, cookie) => {
		const headers = new Headers(request.headers);
		headers.set("content-type", "application/json");
		return send(new Request(request.url, { headers }), "sdk/satellite", "POST", new TextEncoder().encode(JSON.stringify(body)), cookie);
	}, cookieHeaders) : null;
	const support = options.supportAccess?.enabled ? createSupportRoutes({
		project: options.project,
		proxySecret: options.proxySecret,
		app,
		remote,
		configuration: options.supportAccess,
		cookies: cookieHeaders,
		upstream: (request, endpoint, method, body, cookies) => {
			const incoming = new Request(request.url, { headers: request.headers });
			if (body !== void 0) incoming.headers.set("content-type", "application/json");
			return send(incoming, endpoint, method, body === void 0 ? /* @__PURE__ */ new Uint8Array() : new TextEncoder().encode(JSON.stringify(body)), cookies);
		}
	}) : null;
	return async (request, context) => {
		const { all = [] } = await context.params;
		const endpoint = all.join("/");
		const protectedEndpoint = browserPosts.has(endpoint) || endpoint === "profile/emails";
		const failure = (error, status) => Response.json({ error: { message: error } }, {
			status,
			headers: { "cache-control": "no-store" }
		});
		if (request.method === "GET" && endpoint === "popup-return") return popupCompletion();
		if (satellite && endpoint.startsWith("satellite/")) return satellite(request, endpoint);
		if (support && endpoint.startsWith("support/")) return support(request, endpoint);
		if (brokerTwoFactor && endpoint === "broker-two-factor/accept") return brokerTwoFactor.accept(request);
		if (protectedEndpoint) {
			if (new URL(request.url).search || request.method !== (browserPosts.has(endpoint) ? "POST" : "GET")) return failure("Unknown request.", 404);
			if (request.headers.has("authorization") || request.headers.has("sec-fetch-site") && request.headers.get("sec-fetch-site") !== "same-origin" || request.headers.has("origin") && request.headers.get("origin") !== app.origin) return failure("A same-origin browser session is required.", 403);
			if (request.method === "POST" && request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() !== "application/json") return failure("Use a JSON request.", 415);
		}
		if (!["GET", "POST"].includes(request.method) || !(protectedEndpoint || exactPaths.has(endpoint) || pluginPath.test(endpoint) || request.method === "POST" && (endpoint === "sign-in/sso" || endpoint === "organization/join-managed" || endpoint === "organization/access-keys" && !new URL(request.url).search || endpoint === "organization/enrollment" || endpoint === "agent/tasks/decide" || endpoint === "agent/tasks/revoke" || endpoint === "jwt-templates/issue" && !new URL(request.url).search || endpoint === "registration/request" || endpoint === "registration/accept" || endpoint === "sdk/device-accounts/switch" || endpoint === "sdk/device-accounts/remove") || request.method === "GET" && endpoint === "sdk/device-accounts" || request.method === "GET" && endpoint === "agent/tasks" || request.method === "GET" && /^sso\/callback\/(?!\.{1,2}$)[A-Za-z0-9._-]{1,128}$/.test(endpoint) || brokerTwoFactor && endpoint === "broker-two-factor/verify" && request.method === "POST")) return failure("This auth endpoint is not available through the app integration.", 404);
		const appleCallback = request.method === "POST" && endpoint === "callback/apple" && app.protocol === "https:" && request.headers.get("origin") === "https://appleid.apple.com" && request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() === "application/x-www-form-urlencoded" && (request.headers.get("cookie") || "").split(";").some((pair) => {
			const split = pair.trim().indexOf("=");
			const name = pair.trim().slice(0, split).replace(/^__Secure-/, "");
			return split > 0 && [`${prefix}state`, `${prefix}oauth_state`].includes(name) && pair.trim().slice(split + 1).length > 0;
		});
		if (request.method === "POST" && !appleCallback && (request.headers.get("origin") !== app.origin || request.headers.get("sec-fetch-site") === "cross-site")) return failure("A same-origin request is required.", 403);
		let bytes;
		try {
			bytes = request.method === "GET" ? /* @__PURE__ */ new Uint8Array() : await boundedRequestBody(request);
		} catch {
			return failure("The request body could not be read.", 400);
		}
		if (bytes === null) return failure("Request too large.", 413);
		if (appleCallback) {
			const form = new URLSearchParams(new TextDecoder().decode(bytes));
			if (form.getAll("state").length !== 1 || !/^[A-Za-z0-9_-]{16,512}$/.test(form.get("state") || "") || !(form.getAll("code").length === 1 && form.get("code") && !form.has("error") || form.getAll("error").length === 1 && form.get("error") && !form.has("code"))) return failure("Invalid Apple callback.", 400);
		}
		const ip = options.getClientIP?.(request) || "";
		if (ip && !isProxyIP(ip)) return failure("The hosting provider supplied an invalid client address.", 500);
		try {
			const upstream = await send(request, `${endpoint}${new URL(request.url).search}`, request.method, bytes);
			const resultHeaders = new Headers({
				"cache-control": "no-store",
				pragma: "no-cache",
				"x-content-type-options": "nosniff"
			});
			for (const name of [
				"content-type",
				"location",
				"retry-after"
			]) {
				const value = upstream.headers.get(name);
				if (value) resultHeaders.set(name, value);
			}
			const continuation = upstream.headers.get("location");
			if (appleCallback && continuation) {
				const redirect = new URL(continuation, remote.origin);
				if (redirect.origin === remote.origin && redirect.pathname === `/api/projects/${options.project}/auth/callback/apple`) resultHeaders.set("location", `${app.origin}${new URL(request.url).pathname}${redirect.search}`);
			}
			for (const cookie of cookieHeaders(upstream)) resultHeaders.append("set-cookie", cookie);
			const sdkRedirect = sdkContinuation(request, endpoint, upstream, app);
			if (sdkRedirect) {
				resultHeaders.delete("location");
				resultHeaders.set("content-type", "application/json");
				return Response.json(sdkRedirect, { headers: resultHeaders });
			}
			if (upstream.headers.get("content-type")?.includes("application/json")) {
				const body = await upstream.text();
				if (!body.trim()) return new Response(null, {
					status: upstream.status,
					headers: resultHeaders
				});
				const data = JSON.parse(body);
				if (endpoint === "session-tasks/start-mfa" && upstream.ok) {
					if (!data || typeof data !== "object" || !("method" in data) || data.method !== "totp" || !("totpURI" in data) || typeof data.totpURI !== "string" || !data.totpURI.startsWith("otpauth://totp/") || !/^[A-Z2-7]{8,256}={0,6}$/i.test(new URL(data.totpURI).searchParams.getAll("secret").join()) || !("backupCodes" in data) || !Array.isArray(data.backupCodes) || !data.backupCodes.length || !data.backupCodes.every((value) => typeof value === "string" && value.length > 0)) return failure("Setup details were unavailable.", 502);
					return Response.json({
						method: data.method,
						totpURI: data.totpURI,
						backupCodes: data.backupCodes
					}, { headers: resultHeaders });
				}
				if (brokerTwoFactor && endpoint === "broker-two-factor/verify" && upstream.ok) return Response.json(brokerTwoFactor.completion(data, resultHeaders), {
					status: upstream.status,
					headers: resultHeaders
				});
				return Response.json(browserResponse(upstream.ok && brokerTwoFactor ? await brokerTwoFactor.decorate(endpoint, data, resultHeaders) : data, 0, protectedEndpoint), {
					status: upstream.status,
					headers: resultHeaders
				});
			}
			if (protectedEndpoint) return failure("Invalid authentication response.", 502);
			return new Response(upstream.body, {
				status: upstream.status,
				headers: resultHeaders
			});
		} catch {
			return failure("Authentication is temporarily unavailable.", 502);
		}
	};
}
// sdk-server/mcp-resource.ts
function endpoint(value) {
	const url = new URL(value);
	if (url.protocol !== "https:" || url.username || url.password || url.hostname.includes("*") || !/^\/[a-zA-Z0-9_./~-]*$/.test(url.pathname) || url.pathname.includes("//") || value !== url.origin && value !== url.origin + url.pathname) throw new TypeError("Use a canonical HTTPS endpoint.");
	return url;
}
function valid(value) {
	return typeof value === "string" && value.length > 0 && value.length <= 2048 && !/\s/.test(value);
}
/** Advertise OAuth protected resource metadata and check each user grant with AllAuth. */
function createAllAuthMcpResource(options) {
	const { resource, issuer, clientId, clientSecret } = options;
	const server = endpoint(resource);
	const auth = endpoint(issuer);
	const supported = new Set(options.scopes);
	const allowed = new Set(options.allowedClients);
	if (typeof window !== "undefined" || issuer !== auth.origin && !/^\/api\/(?:projects\/[a-z0-9-]+\/)?auth$/.test(auth.pathname) || !valid(clientId) || !valid(clientSecret) || !allowed.size || ![...allowed].every(valid) || !supported.size || ![...supported].every((s) => valid(s) && /^[a-zA-Z0-9:._-]+$/.test(s))) throw new TypeError("Set the server issuer, credentials, allowed clients and supported scopes.");
	const metadataUrl = server.origin + "/.well-known/oauth-protected-resource" + (server.pathname === "/" ? "" : server.pathname);
	const introspect = (issuer === auth.origin ? issuer + "/api/auth" : issuer) + "/oauth2/introspect";
	const authorization = "Basic " + btoa(encodeURIComponent(clientId) + ":" + encodeURIComponent(clientSecret));
	const transport = options.fetch ?? globalThis.fetch;
	return {
		metadataUrl,
		/** Serve publicly on GET at metadataUrl. */
		metadata: () => Response.json({
			resource,
			authorization_servers: [issuer],
			scopes_supported: [...supported],
			bearer_methods_supported: ["header"]
		}),
		/** Stop on a response. Only the success branch carries the verified subject. */
		async authorize(request, required) {
			if (!Array.isArray(required) || !required.length || !required.every((s) => supported.has(s))) throw new TypeError("Require a nonempty set of supported tool scopes.");
			const scopes = [...new Set(required)];
			const reject = (status, error) => {
				const headers = new Headers({ "cache-control": "no-store" });
				if (status === 401 || status === 403) headers.set("www-authenticate", "Bearer resource_metadata=\"" + metadataUrl + "\", scope=\"" + scopes.join(" ") + "\"" + (error ? ", error=\"" + error + "\"" : ""));
				return {
					ok: false,
					response: new Response(null, {
						status,
						headers
					})
				};
			};
			if (request.url !== server.href) return reject(400);
			const header = request.headers.get("authorization");
			if (!header) return reject(401);
			const token = header.length <= 16400 && /^Bearer ([a-zA-Z0-9._~+/-]+=*)$/i.exec(header)?.[1];
			if (!token || token.length > 16384 || request.headers.has("dpop")) return reject(401, "invalid_token");
			let grant;
			try {
				const response = await transport(introspect, {
					method: "POST",
					headers: {
						authorization,
						"content-type": "application/x-www-form-urlencoded"
					},
					body: new URLSearchParams({
						token,
						token_type_hint: "access_token"
					}),
					credentials: "omit",
					redirect: "error",
					cache: "no-store",
					signal: AbortSignal.timeout(5e3)
				});
				if (!response.ok || response.redirected) return reject(503);
				grant = await response.json();
			} catch {
				return reject(503);
			}
			if (!grant || typeof grant !== "object" || Array.isArray(grant)) return reject(503);
			const g = grant;
			const now = Math.floor(Date.now() / 1e3);
			if (g.active !== true || g.token_type !== "Bearer" || g.cnf !== void 0 || g.iss !== issuer || !valid(g.sub) || !valid(g.sid) || !valid(g.client_id) || !allowed.has(g.client_id) || g.azp !== g.client_id || !(g.aud === resource || Array.isArray(g.aud) && g.aud.every(valid) && g.aud.includes(resource)) || typeof g.exp !== "number" || !Number.isSafeInteger(g.exp) || g.exp <= now || typeof g.iat !== "number" || !Number.isSafeInteger(g.iat) || g.iat > now + 5 || g.iat >= g.exp || typeof g.scope !== "string") return reject(401, "invalid_token");
			const granted = new Set(g.scope.split(" "));
			if (!scopes.every((s) => granted.has(s))) return reject(403, "insufficient_scope");
			return {
				ok: true,
				subject: g.sub,
				clientId: g.client_id,
				scopes
			};
		}
	};
}
// sdk-server/index.ts
/** Mount this Fetch handler on the application's auth route. No framework routing context is required. */
function createAllAuthProxy({ basePath, ...options }) {
	const app = origin(options.appOrigin);
	const prefix = proxyBasePath(basePath);
	if (options.satellite && prefix !== "/api/allauth") throw new TypeError("Satellite sessions require the default /api/allauth callback.");
	if (options.supportAccess) {
		if (options.supportAccess.basePath !== void 0 && options.supportAccess.basePath !== prefix) throw new TypeError("The support callback and proxy must share a base path.");
		options.supportAccess = {
			...options.supportAccess,
			basePath: prefix
		};
	}
	if (options.brokerTwoFactor && prefix !== "/api/allauth") throw new TypeError("In-app broker MFA requires the default /api/allauth callback.");
	const proxy = createAllAuthProxy$1(options);
	return async (request) => {
		const url = new URL(request.url);
		if (url.origin !== app.origin || !url.pathname.startsWith(prefix + "/")) return new Response(null, {
			status: 404,
			headers: { "cache-control": "no-store" }
		});
		const all = url.pathname.slice(prefix.length + 1).split("/");
		return proxy(request, { params: Promise.resolve({ all }) });
	};
}
/** Narrow SDK failures without parsing error messages. */
function isAllAuthServerError(value) {
	return value instanceof Error && value.name === "AllAuthServerError" && "status" in value && typeof value.status === "number" && "code" in value && typeof value.code === "string";
}
function failure(status, code, retryAfter) {
	return Object.assign(/* @__PURE__ */ new Error(`AllAuth request failed (${status}, ${code}).`), {
		name: "AllAuthServerError",
		status,
		code,
		...retryAfter ? { retryAfter } : {}
	});
}
function invalidResponse() {
	throw failure(502, "INVALID_ALLAUTH_RESPONSE");
}
function object(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
function string(value) {
	return typeof value === "string" && value.length > 0;
}
function nullableString(value) {
	return value === null || typeof value === "string";
}
function optionalString(value) {
	if (value == null) return null;
	return string(value) ? value : invalidResponse();
}
function parseSession(body) {
	if (body === null) return null;
	if (!object(body) || !object(body.user) || !object(body.session)) invalidResponse();
	const { user, session } = body;
	if (!string(session.id) || !string(user.id) || session.userId !== user.id || !string(session.expiresAt) || !Number.isFinite(Date.parse(session.expiresAt)) || !string(session.createdAt) || !Number.isFinite(Date.parse(session.createdAt)) || typeof user.name !== "string" || typeof user.email !== "string" || typeof user.emailVerified !== "boolean" || user.isAnonymous != null && typeof user.isAnonymous !== "boolean") invalidResponse();
	if (Date.parse(session.expiresAt) <= Date.now()) return null;
	if (user.banned || user.directoryDisabled || session.status != null && session.status !== "active") throw failure(403, "SESSION_RESTRICTED");
	return {
		session: {
			id: session.id,
			userId: user.id,
			expiresAt: session.expiresAt,
			createdAt: session.createdAt,
			activeOrganizationId: optionalString(session.activeOrganizationId),
			activeTeamId: optionalString(session.activeTeamId),
			impersonatedBy: optionalString(session.impersonatedBy)
		},
		user: {
			id: user.id,
			name: user.name,
			email: user.email,
			emailVerified: user.emailVerified,
			isAnonymous: user.isAnonymous === true,
			twoFactorEnabled: user.twoFactorEnabled === true,
			publicMetadata: user.publicMetadata
		}
	};
}
function page({ limit = 25, offset = 0 }) {
	if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0 || offset > 1e5) throw new RangeError("Use a limit of 1 to 100 and an offset of 0 to 100000.");
	return {
		limit,
		offset
	};
}
function checkPage(body, rows, expected) {
	const { limit, offset } = page(expected);
	if (!Array.isArray(rows) || !Number.isSafeInteger(body.total) || typeof body.total !== "number" || body.total < 0 || body.limit !== limit || body.offset !== offset || rows.length !== Math.min(limit, Math.max(0, body.total - offset))) invalidResponse();
	return rows;
}
function isMember(row) {
	return string(row.id) && string(row.userId) && string(row.organizationId) && string(row.role) && string(row.createdAt);
}
function matchesDirectoryRow(collection, row) {
	if (!object(row) || !string(row.id)) return false;
	switch (collection) {
		case "users": return string(row.email) && typeof row.emailVerified === "boolean" && nullableString(row.image) && nullableString(row.banExpires) && typeof row.name === "string" && string(row.createdAt) && string(row.updatedAt) && [
			row.banned,
			row.directoryDisabled,
			row.twoFactorEnabled
		].every((flag) => flag === null || typeof flag === "boolean");
		case "organizations": return string(row.name) && string(row.slug) && string(row.createdAt) && nullableString(row.logo);
		case "members": return isMember(row);
		case "roles": return string(row.role) && typeof row.builtIn === "boolean" && object(row.permission) && Object.values(row.permission).every((actions) => Array.isArray(actions) && actions.every(string));
	}
}
function origin(input) {
	const url = new URL(input);
	const local = [
		"localhost",
		"127.0.0.1",
		"[::1]"
	].includes(url.hostname);
	if (url.hostname.includes("*") || input !== url.origin && input !== url.origin + "/" || url.protocol !== "https:" && !(url.protocol === "http:" && local)) throw new TypeError("Use an exact HTTPS origin or HTTP loopback for development.");
	return url;
}
const encoder = new TextEncoder();
const algorithm = {
	name: "HMAC",
	hash: "SHA-256"
};
function projectCookies(headers, prefix, secure) {
	return (headers.get("cookie") ?? "").split(";").map((pair) => pair.trim()).filter((pair) => pair.includes("=") && pair.replace(/^__Secure-/, "").startsWith(prefix)).map((pair) => secure && !pair.startsWith("__Secure-") ? "__Secure-" + pair : pair).join("; ");
}
function copyCookies(source, target, prefix, secure) {
	for (const cookie of responseCookies(source)) {
		if (!cookie.split("=", 1)[0]?.replace(/^__Secure-/, "").startsWith(prefix)) continue;
		const parts = cookie.split(";").map((part) => part.trim());
		const pair = parts.shift();
		const attrs = parts.filter((part) => !/^(?:path\s*=|domain\s*=|secure$)/i.test(part));
		target.append("set-cookie", [
			secure ? pair : pair.replace(/^__Secure-/, ""),
			...attrs,
			"Path=/",
			...secure ? ["Secure"] : []
		].join("; "));
	}
}
async function send(transport, url, headers, body) {
	let response;
	try {
		response = await transport(url, {
			method: body === void 0 ? "GET" : "POST",
			headers,
			body,
			credentials: "omit",
			cache: "no-store",
			redirect: "error",
			signal: AbortSignal.timeout(15e3)
		});
	} catch {
		throw failure(503, "ALLAUTH_UNAVAILABLE");
	}
	let value;
	try {
		value = await response.json();
	} catch {
		if (response.ok) invalidResponse();
	}
	if (!response.ok) {
		const code = object(value) && typeof value.code === "string" && /^[A-Z0-9_]{1,100}$/.test(value.code) ? value.code : "ALLAUTH_REQUEST_FAILED";
		throw failure(response.status, code, response.headers.get("retry-after"));
	}
	if (response.redirected) invalidResponse();
	return {
		value,
		headers: response.headers
	};
}
function credential(key) {
	if (!key || !/^aabk_[a-f0-9-]{36}_[A-Za-z0-9_-]{43}$/.test(key)) throw new TypeError("Supply the server-only backend credential for this operation.");
	return new Headers({
		accept: "application/json",
		"allauth-backend-key": key
	});
}
function actor(input, override) {
	return {
		organizationId: input.organizationId,
		actorId: input.actorId,
		...override?.operator === true ? { operator: true } : {}
	};
}
const machineIdPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const tokenPattern = /^aamt_[A-Za-z0-9_-]{43}$/;
function validScopes(values) {
	return Array.isArray(values) && values.length > 0 && values.length <= 16 && new Set(values).size === values.length && values.every((v) => string(v) && v.length <= 80 && /^[a-z][a-z0-9._-]*:[a-z][a-z0-9._-]*$/.test(v));
}
function machineClient(transport, url, key) {
	async function call(body, bearer) {
		if (!key || !/^aamk_[A-Za-z0-9_-]{43}$/.test(key)) throw new TypeError("Supply a server-only machine key.");
		const headers = new Headers({
			"allauth-machine-key": key,
			"content-type": "application/json",
			accept: "application/json"
		});
		if (bearer) headers.set("authorization", "Bearer " + bearer);
		const { value } = await send(transport, url, headers, JSON.stringify(body));
		if (!object(value)) invalidResponse();
		return value;
	}
	function requirements({ audience, scopes }) {
		if (!string(audience) || !machineIdPattern.test(audience) || !validScopes(scopes)) throw new TypeError("Supply a machine audience and required scopes.");
		return {
			audience,
			scopes: [...scopes]
		};
	}
	function grant(value, access) {
		const { id, audience, expiresAt, scopes } = value;
		if (!string(id) || !machineIdPattern.test(id) || audience !== access.audience || !string(expiresAt) || !(Date.parse(expiresAt) > Date.now()) || !validScopes(scopes) || !access.scopes.every((s) => scopes.includes(s))) invalidResponse();
		return {
			id,
			audience: access.audience,
			scopes: [...scopes],
			expiresAt
		};
	}
	function machine(value, access) {
		if (!string(value.machineId) || !machineIdPattern.test(value.machineId)) invalidResponse();
		return {
			...grant(value, access),
			machineId: value.machineId
		};
	}
	return {
		/** Issue a short-lived token for an administrator-approved audience and scope set. */
		async issue({ audience, scopes, expiresInSeconds }) {
			const access = requirements({
				audience,
				scopes
			});
			if (expiresInSeconds !== void 0 && (!Number.isInteger(expiresInSeconds) || expiresInSeconds < 1 || expiresInSeconds > 3600)) throw new TypeError("Machine token lifetime must be between 1 and 3600 seconds.");
			const value = await call({
				action: "issue",
				...access,
				expiresInSeconds
			});
			const record = machine(value, access);
			if (!string(value.token) || !tokenPattern.test(value.token) || record.scopes.length !== access.scopes.length) invalidResponse();
			return {
				...record,
				token: value.token
			};
		},
		/** Introspect a machine token with the intended recipient's own machine key. */
		async verify({ token, audience, scopes }) {
			if (!string(token) || !tokenPattern.test(token)) throw new TypeError("Invalid machine token.");
			const access = requirements({
				audience,
				scopes
			});
			const value = await call({
				action: "verify",
				scopes: access.scopes
			}, token);
			if (value.kind !== "machine") invalidResponse();
			return {
				kind: "machine",
				...machine(value, access)
			};
		},
		/** Introspect an organization-owned key against a trusted tenant and receiving machine. */
		async verifyOrganizationKey({ key: credential, organizationId, audience, scopes }) {
			if (!string(credential) || !/^aaok_[A-Za-z0-9_-]{43}$/.test(credential) || !string(organizationId) || organizationId.length > 160 || /\p{Cc}/u.test(organizationId)) throw new TypeError("Invalid organization key or organization identifier.");
			const access = requirements({
				audience,
				scopes
			});
			const value = await call({
				action: "verifyOrganizationKey",
				organizationId,
				scopes: access.scopes
			}, credential);
			if (value.kind !== "organization" || value.organizationId !== organizationId) invalidResponse();
			return {
				kind: "organization",
				...grant(value, access),
				organizationId
			};
		},
		/** Revoke one token as its issuer or its audience. */
		async revoke({ id }) {
			if (!string(id) || !machineIdPattern.test(id)) throw new TypeError("Invalid machine token identifier.");
			if ((await call({
				action: "revoke",
				id
			})).revoked !== true) invalidResponse();
			return { revoked: true };
		}
	};
}
function billingClient(transport, url, secret) {
	function hex(bytes) {
		return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, "0")).join("");
	}
	function code(value) {
		if (!string(value) || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,99}$/.test(value)) throw new TypeError("Invalid billing code.");
		return value;
	}
	async function call(subject, action, fields) {
		if (!secret || !/^aatu_[\w-]{43}$/.test(secret)) throw new TypeError("Supply a server-only billing usage key.");
		if (!object(subject) || Object.keys(subject).length !== 1 || !Object.hasOwn(subject, "userId") && !Object.hasOwn(subject, "organizationId")) throw new TypeError("Select exactly one billing subject.");
		const field = Object.hasOwn(subject, "userId") ? "userId" : "organizationId";
		const id = subject[field];
		if (!string(id) || id.length > 160) throw new TypeError("Invalid billing subject.");
		const body = JSON.stringify({
			action,
			subject: { [field]: id },
			...fields
		});
		const timestamp = String(Math.floor(Date.now() / 1e3));
		const digest = hex(await crypto.subtle.digest("SHA-256", encoder.encode(body)));
		const message = [
			timestamp,
			"POST",
			url.pathname,
			digest
		].join("\n");
		const key = await crypto.subtle.importKey("raw", encoder.encode(secret), algorithm, false, ["sign"]);
		const signature = hex(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
		const { value } = await send(transport, url.href, new Headers({
			accept: "application/json",
			"content-type": "application/json",
			"x-allauth-usage-timestamp": timestamp,
			"x-allauth-usage-signature": signature
		}), body);
		if (!object(value)) invalidResponse();
		return value;
	}
	async function report(subject, action, { feature, value, idempotencyKey }) {
		if (!Number.isInteger(value) || value < (action === "usage" ? 1 : 0) || value > 1e9) throw new TypeError("Invalid metered amount.");
		const response = await call(subject, action, {
			feature: code(feature),
			value,
			idempotencyKey: code(idempotencyKey)
		});
		if (typeof response.queued !== "boolean") invalidResponse();
		return { queued: response.queued };
	}
	return {
		/** Check an entitlement, plan or seat threshold on a current subscription. */
		async guard(subject, { plan, entitlement, minimumSeats }) {
			if (plan === void 0 && entitlement === void 0 && minimumSeats === void 0 || minimumSeats !== void 0 && (!Number.isInteger(minimumSeats) || minimumSeats < 1 || minimumSeats > 1e6)) throw new TypeError("Supply valid subscription requirements.");
			const response = await call(subject, "guard", {
				plan: plan === void 0 ? void 0 : code(plan),
				entitlement: entitlement === void 0 ? void 0 : code(entitlement),
				minimumSeats
			});
			if (typeof response.allowed !== "boolean") invalidResponse();
			return response.allowed;
		},
		/** Ask the configured billing service for feature access. */
		async check(subject, feature) {
			const response = await call(subject, "check", { feature: code(feature) });
			if (typeof response.allowed !== "boolean") invalidResponse();
			return response.allowed;
		},
		/** Record positive usage with an idempotency key. May incur customer charges. */
		usage: (subject, event) => report(subject, "usage", event),
		/** Set absolute headcount on a supported provider. May incur customer charges. */
		seats: (subject, event) => report(subject, "seats", event)
	};
}
/** Create a project-scoped server client. No caller-supplied URL, token or HTTP headers select authority. */
function createAllAuthServer(options) {
	const { project, proxySecret, directoryKey, organizationsKey } = options;
	if (!string(project) || !/^[a-z][a-z0-9-]{1,47}$/.test(project) || [
		"admin",
		"platform",
		"auth",
		"api",
		"allauth",
		"public",
		"internal"
	].includes(project)) throw new TypeError("Invalid AllAuth project slug.");
	const service = origin(options.allauthURL ?? "https://allauth.co");
	const app = options.appOrigin === void 0 ? void 0 : origin(options.appOrigin);
	if ((app || proxySecret !== void 0) && (!app || !proxySecret || !/^[a-f0-9]{64}$/.test(proxySecret))) throw new TypeError("Supply both the application origin and server-only proxy secret.");
	if (directoryKey && directoryKey === organizationsKey) throw new TypeError("Directory and organization credentials must be separate.");
	const base = `${service.origin}/api/projects/${project}/auth`;
	const prefix = `allauth_project_${project}.`;
	const transport = options.fetch ?? ((url, init) => globalThis.fetch(url, init));
	async function signed(request, path, body) {
		if (!app || !proxySecret) throw new TypeError("Session checks require the application origin and proxy secret.");
		const target = base + path;
		const url = new URL(target);
		const headers = new Headers({
			accept: "application/json",
			origin: app.origin,
			cookie: projectCookies(request.headers, prefix, app.protocol === "http:" && service.protocol === "https:")
		});
		await signProxyRequest(headers, proxySecret, url, body === void 0 ? "GET" : "POST", app.origin, "", encoder.encode(body ?? ""));
		if (body !== void 0) headers.set("content-type", "application/json");
		const agent = request.headers.get("user-agent");
		if (agent) headers.set("user-agent", agent);
		return send(transport, target, headers, body);
	}
	/** Return the latest authenticated identity or null. Transport and admission failures throw. */
	async function getSession(request, { responseHeaders } = {}) {
		const result = await signed(request, responseHeaders ? "/get-session" : "/get-session?disableRefresh=true");
		const principal = parseSession(result.value);
		if (responseHeaders) copyCookies(result.headers, responseHeaders, prefix, app?.protocol === "https:");
		return principal;
	}
	/** Require an active user. Guest and support sessions need explicit opt-in. */
	async function requireSession(request, guard = {}) {
		const principal = await getSession(request, guard);
		if (!principal) throw failure(401, "SESSION_REQUIRED");
		if (principal.user.isAnonymous && !guard.allowAnonymous || principal.session.impersonatedBy && !guard.allowImpersonation || guard.requireVerifiedEmail && !principal.user.emailVerified) throw failure(403, "SESSION_RESTRICTED");
		return principal;
	}
	/** Ask the live realm about one explicit organization. A refusal or outage cannot grant access. */
	async function hasPermission(request, { organizationId, permissions }) {
		if (!string(organizationId) || !object(permissions) || !Object.keys(permissions).length || !Object.values(permissions).every((actions) => Array.isArray(actions) && actions.length && actions.every(string))) throw new TypeError("Provide an organization and nonempty permission requirements.");
		const { value } = await signed(request, "/organization/has-permission", JSON.stringify({
			organizationId,
			permissions
		}));
		if (!object(value) || typeof value.success !== "boolean" || value.error != null) invalidResponse();
		return value.success;
	}
	/** Reject requests that lack the supplied organization permissions. */
	async function requirePermission(request, input) {
		if (!await hasPermission(request, input)) throw failure(403, "PERMISSION_REQUIRED");
	}
	async function list(collection, input, filters) {
		const { limit, offset } = page(input);
		const params = new URLSearchParams({
			limit: String(limit),
			offset: String(offset)
		});
		for (const [name, id] of Object.entries(filters)) {
			if (id === void 0) continue;
			if (!string(id)) throw new TypeError("A directory ID must not be empty.");
			params.set(name, id);
		}
		const { value } = await send(transport, `${base}/service-directory/${collection}?${params}`, credential(directoryKey));
		if (!object(value) || value.project !== project || !string(value.projectId) || value.environment !== "development" && value.environment !== "production") invalidResponse();
		const rows = checkPage(value, value[collection], input);
		for (const row of rows) if (!matchesDirectoryRow(collection, row) || filters.userId && filters.userId !== (collection === "users" ? row.id : row.userId) || filters.organizationId && collection !== "roles" && filters.organizationId !== (collection === "organizations" ? row.id : row.organizationId)) invalidResponse();
		return value;
	}
	const directory = {
		/** Read public user identity and restriction flags. */
		users: (input = {}) => list("users", input, { userId: input.userId }),
		/** List organizations or look up one exact organization ID. */
		organizations: (input = {}) => list("organizations", input, { organizationId: input.organizationId }),
		/** List memberships by user or organization, with optional intersection. */
		members(input) {
			if (!input.userId && !input.organizationId) throw new TypeError("A member filter is required.");
			return list("members", input, {
				userId: input.userId,
				organizationId: input.organizationId
			});
		},
		/** Read built-in and custom role definitions. */
		roles: (input) => list("roles", input, { organizationId: input.organizationId })
	};
	async function manage(action, fields) {
		const headers = credential(organizationsKey);
		headers.set("content-type", "application/json");
		const { value } = await send(transport, base + "/managed-organizations", headers, JSON.stringify({
			...fields,
			action
		}));
		if (!object(value)) invalidResponse();
		return value;
	}
	async function organization(action, fields) {
		const { organization: row } = await manage(action, fields);
		if (!object(row) || !string(row.id) || !string(row.name) || !string(row.externalId) || !string(row.slug) || !nullableString(row.logo) || row.joinPolicy !== "restricted" && row.joinPolicy !== "open" || fields.organizationId && row.id !== fields.organizationId || fields.externalId && row.externalId !== fields.externalId) invalidResponse();
		return row;
	}
	function invitation(row, organizationId) {
		if (!object(row) || !string(row.id) || row.organizationId !== organizationId || !string(row.email) || !string(row.status) || !string(row.expiresAt) || !nullableString(row.role)) invalidResponse();
		return row;
	}
	async function changeMember(action, input, override, role) {
		const result = await manage(action, {
			...actor(input, override),
			memberId: input.memberId,
			role
		});
		const { member, formerOwner } = result;
		if (!object(member) || !isMember(member) || member.organizationId !== input.organizationId || member.id !== input.memberId || formerOwner !== void 0 && (!object(formerOwner) || !isMember(formerOwner) || formerOwner.organizationId !== input.organizationId)) invalidResponse();
		return result;
	}
	return {
		getSession,
		billing: billingClient(transport, new URL("/api/projects/" + project + "/tenant-billing/usage", service), options.billingKey),
		machines: machineClient(transport, service.origin + "/api/projects/" + project + "/machines", options.machineKey),
		requireSession,
		hasPermission,
		requirePermission,
		directory,
		managedOrganizations: {
			/** Create or retrieve the organization bound to the external ID and initial owner. */
			create(input) {
				const { name, logo, slug, ownerId, externalId, joinPolicy } = input;
				return organization("create", {
					name,
					logo,
					slug,
					ownerId,
					externalId,
					joinPolicy
				});
			},
			/** Load a managed organization by its AllAuth ID. */
			get: (organizationId) => organization("get", { organizationId }),
			/** Change display settings or joining policy. The external ID and slug are immutable. */
			update(input) {
				const { organizationId, name, logo, joinPolicy } = input;
				return organization("update", {
					organizationId,
					name,
					logo,
					joinPolicy
				});
			},
			/** Read the invitation roster on behalf of a live, authorized actor. */
			async listInvitations(input, override) {
				const { invitations, ...rest } = await manage("list-invitations", {
					...actor(input, override),
					...page(input)
				});
				const entries = checkPage(rest, invitations, input).map((item) => invitation(item, input.organizationId));
				return {
					...page(input),
					total: rest.total,
					invitations: entries
				};
			},
			/** Issue or explicitly resend an invitation to an organization. */
			async invite(input, override) {
				const { email, role, resend } = input;
				return invitation((await manage("invite", {
					...actor(input, override),
					email,
					role,
					resend
				})).invitation, input.organizationId);
			},
			/** Revoke a pending invitation. */
			async revokeInvite(input, override) {
				return invitation((await manage("revoke-invite", {
					...actor(input, override),
					invitationId: input.invitationId
				})).invitation, input.organizationId);
			},
			/** Change one ordinary member's role. */
			async setMemberRole(input, override) {
				return (await changeMember("set-member-role", input, override, input.role)).member;
			},
			/** Remove one ordinary member. */
			async removeMember(input, override) {
				return (await changeMember("remove-member", input, override)).member;
			},
			/** Atomically transfer ownership. A repeated transfer may omit formerOwner. */
			transferOwner: (input, override) => changeMember("transfer-owner", input, override)
		}
	};
}
function decodeKey(value) {
	if (!/^[A-Za-z0-9+/]{43}=$/.test(value)) return;
	const decoded = atob(value);
	if (btoa(decoded) !== value) return;
	return Uint8Array.from(decoded, (character) => character.charCodeAt(0));
}
/** Verify the exact request bytes and a five-minute signing window before parsing an AllAuth webhook. */
async function verifyWebhook(request, secret) {
	const bytes = secret.startsWith("whsec_") && decodeKey(secret.slice(6));
	if (!bytes) throw new TypeError("Provide the AllAuth webhook signing secret.");
	const invalid = () => failure(400, "INVALID_WEBHOOK");
	const id = request.headers.get("webhook-id");
	const timestamp = request.headers.get("webhook-timestamp");
	const signatures = request.headers.get("webhook-signature");
	if (request.method !== "POST" || !id || !/^[A-Za-z0-9_-]{1,160}$/.test(id) || !timestamp || !/^\d{10}$/.test(timestamp) || Math.abs(Date.now() / 1e3 - Number(timestamp)) > 300 || !signatures || signatures.length > 4096 || request.bodyUsed || !request.body) throw invalid();
	const reader = request.body.getReader();
	const chunks = [encoder.encode(`${id}.${timestamp}.`)];
	let size = chunks[0].length;
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			size += value.length;
			if (size - chunks[0].length > 262144) {
				reader.cancel().catch(() => {});
				throw invalid();
			}
			chunks.push(value);
		}
	} finally {
		reader.releaseLock();
	}
	const signed = new Uint8Array(size);
	let offset = 0;
	for (const chunk of chunks) {
		signed.set(chunk, offset);
		offset += chunk.length;
	}
	const key = await crypto.subtle.importKey("raw", bytes, algorithm, false, ["verify"]);
	for (const candidate of signatures.split(" ")) {
		const digest = candidate.startsWith("v1,") && decodeKey(candidate.slice(3));
		if (!digest || !await crypto.subtle.verify("HMAC", key, digest, signed)) continue;
		let body;
		try {
			body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(signed.subarray(chunks[0].length)));
		} catch {
			throw invalid();
		}
		if (!object(body) || !string(body.id) || !string(body.type) || !string(body.timestamp) || !object(body.data) || !object(body.data.event) || body.data.event.id !== body.id || body.data.event.type !== body.type || body.data.event.createdAt !== body.timestamp || !object(body.data.event.metadata) || !string(body.data.event.outcome) || ![
			"success",
			"failure",
			"blocked"
		].includes(body.data.event.outcome)) throw invalid();
		const user = body.data.user;
		if (user !== void 0 && (!object(user) || !string(user.id) || typeof user.email !== "string" || typeof user.name !== "string" || typeof user.emailVerified !== "boolean" || user.image !== void 0 && typeof user.image !== "string" || user.publicMetadata !== void 0 && !object(user.publicMetadata))) throw invalid();
		return {
			deliveryId: id,
			id: body.id,
			type: body.type,
			timestamp: body.timestamp,
			data: body.data
		};
	}
	throw invalid();
}
export { createAllAuthMcpResource, createAllAuthProxy, createAllAuthServer, isAllAuthServerError, verifyWebhook };
