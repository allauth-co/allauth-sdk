import { WebAuthnAbortService, WebAuthnError, startAuthentication, startRegistration } from "@simplewebauthn/browser";
// sdk/client-passkeys.ts
function passkeyResult(result, response, includeResponse) {
	return includeResponse ? {
		...result,
		webauthn: {
			response,
			clientExtensionResults: response.clientExtensionResults
		}
	} : result;
}
let activeCeremony;
async function runCeremony(signal, start) {
	signal?.throwIfAborted();
	const ceremony = Symbol();
	activeCeremony = ceremony;
	const cancel = () => {
		if (activeCeremony === ceremony) WebAuthnAbortService.cancelCeremony();
	};
	signal?.addEventListener("abort", cancel, { once: true });
	try {
		const result = await start();
		signal?.throwIfAborted();
		return result;
	} finally {
		signal?.removeEventListener("abort", cancel);
		if (activeCeremony === ceremony) activeCeremony = void 0;
	}
}
function registrationError(cause, signal) {
	if (signal?.aborted) return {
		data: null,
		error: {
			code: "ERROR_CEREMONY_ABORTED",
			message: "Registration cancelled",
			status: 400,
			statusText: "BAD_REQUEST"
		}
	};
	if (cause instanceof WebAuthnError) {
		const message = cause.code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED" ? "Previously registered" : cause.code === "ERROR_CEREMONY_ABORTED" ? "Registration cancelled" : cause.message;
		return {
			data: null,
			error: {
				code: cause.code,
				message,
				status: 400,
				statusText: "BAD_REQUEST"
			}
		};
	}
	return {
		data: null,
		error: {
			code: "UNKNOWN_ERROR",
			message: cause instanceof Error ? cause.message : "Unknown error",
			status: 500,
			statusText: "INTERNAL_SERVER_ERROR"
		}
	};
}
function createPasskeyActions(request) {
	return {
		signInPasskey: async (options, fetchOptions) => {
			const requestOptions = {
				...options?.fetchOptions,
				...fetchOptions
			};
			const challenge = await request("passkey/generate-authenticate-options", requestOptions);
			if (!challenge.data) return {
				data: null,
				error: challenge.error
			};
			const optionsJSON = challenge.data;
			let assertion;
			try {
				assertion = await runCeremony(requestOptions.signal, () => startAuthentication({
					optionsJSON: {
						...optionsJSON,
						extensions: optionsJSON.extensions || options?.extensions ? {
							...optionsJSON.extensions,
							...options?.extensions
						} : void 0
					},
					useBrowserAutofill: options?.autoFill
				}));
			} catch (cause) {
				return {
					data: null,
					error: {
						code: !requestOptions.signal?.aborted && cause instanceof WebAuthnError ? cause.code : "AUTH_CANCELLED",
						message: "Auth cancelled",
						status: 400,
						statusText: "BAD_REQUEST"
					}
				};
			}
			const { clientExtensionResults: _extensionResults, ...response } = assertion;
			return passkeyResult(await request("passkey/verify-authentication", {
				...requestOptions,
				body: { response }
			}), assertion, options?.returnWebAuthnResponse);
		},
		addPasskey: async (options, fetchOptions) => {
			const requestOptions = {
				...options?.fetchOptions,
				...fetchOptions
			};
			const challenge = await request("passkey/generate-register-options", {
				...requestOptions,
				query: {
					authenticatorAttachment: options?.authenticatorAttachment,
					name: options?.name || void 0,
					context: options?.context || void 0
				}
			});
			if (!challenge.data) return {
				data: null,
				error: challenge.error
			};
			const optionsJSON = challenge.data;
			try {
				const attestation = await runCeremony(requestOptions.signal, () => startRegistration({
					optionsJSON: {
						...optionsJSON,
						extensions: optionsJSON.extensions || options?.extensions ? {
							...optionsJSON.extensions,
							...options?.extensions
						} : void 0
					},
					useAutoRegister: options?.useAutoRegister
				}));
				const { clientExtensionResults: _extensionResults, ...response } = attestation;
				const result = await request("passkey/verify-registration", {
					...requestOptions,
					body: {
						response,
						name: options?.name,
						...options?.createSession && { createSession: true }
					}
				});
				return result.data ? passkeyResult(result, attestation, options?.returnWebAuthnResponse) : result;
			} catch (cause) {
				return registrationError(cause, requestOptions.signal);
			}
		}
	};
}
// sdk/client-query.ts
function createClientQuery(load, onChange, onMount) {
	const listeners = /* @__PURE__ */ new Set();
	let active;
	let dirty = true;
	let updatedAt = 0;
	let cleanup;
	function publish(state) {
		snapshot = state;
		for (const listener of listeners) listener();
	}
	function refetch(options) {
		if (active && !options?.query) return active.promise;
		active?.controller.abort();
		dirty = false;
		const controller = new AbortController();
		const promise = Promise.resolve().then(async () => {
			if (controller.signal.aborted) return;
			const result = await load({
				query: options?.query,
				signal: controller.signal
			});
			if (controller.signal.aborted) return;
			const previous = snapshot.data;
			const data = result.error && result.error.status !== 401 ? previous : result.data;
			updatedAt = Date.now();
			publish({
				data,
				error: result.error,
				isPending: false,
				isRefetching: false,
				refetch
			});
			if (previous !== data) onChange?.(previous, data);
		}).finally(() => {
			if (active?.controller === controller) active = void 0;
		});
		active = {
			controller,
			promise
		};
		publish({
			...snapshot,
			error: null,
			isPending: snapshot.data === null,
			isRefetching: true
		});
		return promise;
	}
	const initial = {
		data: null,
		error: null,
		isPending: true,
		isRefetching: false,
		refetch
	};
	let snapshot = initial;
	const read = () => snapshot;
	const readServer = () => initial;
	function subscribe(listener) {
		listeners.add(listener);
		if (listeners.size === 1) {
			if (dirty || Date.now() - updatedAt >= 1e3) refetch();
			cleanup = onMount?.(() => {
				if (Date.now() - updatedAt >= 5e3 && !active) refetch();
			});
		}
		return () => {
			listeners.delete(listener);
			if (listeners.size === 0) {
				cleanup?.();
				cleanup = void 0;
			}
		};
	}
	function invalidate(clear = false) {
		active?.controller.abort();
		active = void 0;
		dirty = true;
		if (clear) publish(initial);
		if (listeners.size) refetch();
	}
	return {
		invalidate,
		subscribe,
		read,
		readServer
	};
}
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
/** Produces the absolute same-origin callback required by the auth service. */
function appCallback(value, origin) {
	return new URL(appPath(value), origin).href;
}
/** Read only public message fields, including native proxy error wrappers. */
function authError(error) {
	const seen = /* @__PURE__ */ new Set();
	const message = (value, depth = 0) => {
		if (depth > 4) return;
		if (typeof value === "string" && value.trim()) return value.trim().slice(0, 1e3);
		if (!value || typeof value !== "object" || seen.has(value)) return;
		seen.add(value);
		const fields = value;
		if (typeof fields.message === "string" && fields.message.trim()) return fields.message.trim().slice(0, 1e3);
		return message(fields.error, depth + 1) ?? message(fields.cause, depth + 1);
	};
	return message(error) ?? "The request could not be completed. Please try again.";
}
// sdk/client-core.ts
const sessionActions = /* @__PURE__ */ new Set([
	"profile/emails/verify",
	"sign-out",
	"update-user",
	"sign-up/email",
	"sign-in/email",
	"sign-in/username",
	"sign-in/anonymous",
	"sign-in/email-otp",
	"verify-email",
	"email-otp/verify-email",
	"delete-user",
	"delete-anonymous-user",
	"change-email",
	"change-password",
	"passkey/verify-authentication",
	"organization/set-active",
	"organization/set-active-team",
	"organization/create",
	"organization/delete",
	"organization/remove-member",
	"organization/leave",
	"organization/accept-invitation"
]);
const organizationListActions = /* @__PURE__ */ new Set([
	"organization/join-managed",
	"organization/enrollment",
	"organization/create",
	"organization/update",
	"organization/delete",
	"organization/leave",
	"organization/remove-member",
	"organization/accept-invitation"
]);
const identityActions = /* @__PURE__ */ new Set([
	"session-tasks/verify-sms",
	"sign-up/phone-number",
	"session-tasks/select-organization",
	"session-tasks/verify-mfa",
	"sdk/device-accounts/switch",
	"sign-in/phone-number",
	"sign-in/email",
	"sign-in/username",
	"sign-in/anonymous",
	"sign-in/email-otp",
	"sign-up/email",
	"passkey/verify-authentication",
	"sign-out",
	"delete-user",
	"delete-anonymous-user"
]);
const passkeyListActions = /* @__PURE__ */ new Set([
	"passkey/verify-registration",
	"passkey/delete-passkey",
	"passkey/update-passkey"
]);
function record(value) {
	return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
function validTaskResult(endpoint, data) {
	if (!data || data.redirect || data.twoFactorRedirect) return false;
	if (data.sessionTaskRedirect === true) {
		if (data.session || data.user || data.cancelled) return false;
		if (endpoint === "session-tasks/status" && data.task === "verify-sms") return typeof data.suffix === "string" && /^\d{4}$/.test(data.suffix);
		if ((endpoint === "session-tasks/status" || endpoint === "session-tasks/verify-sms") && data.task === "select-organization") return Array.isArray(data.organizations) && data.organizations.every((item) => typeof item?.id === "string" && typeof item?.name === "string") && typeof data.hasMore === "boolean";
		return (endpoint === "session-tasks/status" || endpoint === "session-tasks/verify-sms" || endpoint === "session-tasks/select-organization") && data.task === "enroll-mfa" && typeof data.passwordRequired === "boolean";
	}
	if (data.cancelled) return endpoint === "session-tasks/cancel" && data.cancelled === true && !data.session && !data.user;
	if (endpoint === "session-tasks/start-mfa") return !data.session && !data.user && data.method === "totp" && typeof data.totpURI === "string" && data.totpURI.startsWith("otpauth://totp/") && Array.isArray(data.backupCodes) && data.backupCodes.length > 0 && data.backupCodes.every((value) => typeof value === "string" && value.length > 0);
	const session = record(data.session), user = record(data.user);
	return (endpoint === "session-tasks/verify-mfa" || endpoint === "session-tasks/verify-sms" || endpoint === "session-tasks/select-organization") && typeof session?.id === "string" && !!session.id && typeof user?.id === "string" && !!user.id && user.id === session.userId;
}
function requestFailure(aborted) {
	return {
		data: null,
		error: {
			code: aborted ? "REQUEST_ABORTED" : "NETWORK_ERROR",
			status: 0,
			statusText: "",
			message: aborted ? "The request was cancelled." : "Could not reach AllAuth. Please try again."
		}
	};
}
function navigate(value, appOrigin) {
	if (typeof value !== "string" || typeof window === "undefined") return;
	try {
		const target = new URL(value, appOrigin);
		if ((target.protocol === "https:" || target.origin === appOrigin) && !target.username && !target.password) window.location.assign(target.href);
	} catch {}
}
function listenForSessionUpdates(path, refresh, invalidate) {
	if (typeof window === "undefined") return () => {};
	const visible = () => {
		if (document.visibilityState === "visible" && navigator.onLine !== false) refresh();
	};
	const storage = (event) => {
		if (event.key === `allauth:session:${path}` || event.key === "better-auth.message") invalidate();
	};
	document.addEventListener("visibilitychange", visible);
	window.addEventListener("online", visible);
	window.addEventListener("storage", storage);
	return () => {
		document.removeEventListener("visibilitychange", visible);
		window.removeEventListener("online", visible);
		window.removeEventListener("storage", storage);
	};
}
/** Create a cookie-only client whose requests stay within the app's signed proxy. */
function createBrowserClient(basePath, onTwoFactorRedirect, useStore = (_, read) => read(), reactVersion, onSessionTaskRedirect) {
	const path = proxyBasePath(basePath);
	async function request(endpoint, options = {}) {
		if (options.signal?.aborted) return requestFailure(true);
		const origin = typeof window === "undefined" ? "http://localhost" : window.location.origin;
		const url = new URL(`${path}/${endpoint}`, origin);
		if (url.origin !== origin || !url.pathname.startsWith(`${path}/`)) throw new Error("AllAuth requests must use the app's same-origin proxy.");
		for (const [key, value] of Object.entries(options.query ?? {})) if (value !== void 0) url.searchParams.set(key, String(value));
		const headers = new Headers(options.headers);
		headers.set("accept", "application/json");
		if (reactVersion) headers.set("x-allauth-sdk-version", reactVersion);
		else headers.delete("x-allauth-sdk-version");
		if (options.body !== void 0) headers.set("content-type", "application/json");
		const method = options.method ?? (options.body === void 0 ? "GET" : "POST");
		let response;
		let value;
		try {
			response = await fetch(url.href, {
				method,
				headers,
				body: options.body === void 0 ? void 0 : JSON.stringify(options.body),
				credentials: "same-origin",
				cache: "no-store",
				redirect: "error",
				signal: options.signal
			});
			const body = await response.text();
			if (body) try {
				value = JSON.parse(body);
			} catch {
				value = void 0;
			}
		} catch {
			return requestFailure(options.signal?.aborted === true);
		}
		if (options.signal?.aborted) return requestFailure(true);
		const fields = record(value);
		if (!response.ok) {
			const details = record(fields?.error);
			const code = fields?.code ?? details?.code;
			return {
				data: null,
				error: {
					status: response.status,
					statusText: response.statusText,
					code: typeof code === "string" ? code : void 0,
					message: authError(value),
					retryAfter: response.headers.get("retry-after") ?? void 0
				}
			};
		}
		if (value === void 0 && response.status !== 204 || endpoint.startsWith("session-tasks/") && !validTaskResult(endpoint, fields)) return {
			data: null,
			error: {
				code: "INVALID_RESPONSE",
				status: response.status,
				statusText: response.statusText,
				message: "AllAuth returned an unreadable response."
			}
		};
		if (fields?.sessionTaskRedirect === true) {
			if (!endpoint.startsWith("session-tasks/")) {
				invalidateIdentity(true);
				broadcastSessionChange();
				onSessionTaskRedirect?.(fields.task === "verify-sms" || fields.task === "select-organization" || fields.task === "enroll-mfa" ? fields.task : void 0);
			}
		} else if (fields?.twoFactorRedirect === true) {
			const methods = fields.twoFactorMethods;
			onTwoFactorRedirect(Array.isArray(methods) ? methods.filter((method) => typeof method === "string") : void 0);
		} else if (fields?.redirect === true) navigate(fields.url, origin);
		invalidateAfterSuccess(endpoint, method, fields);
		return {
			data: value ?? null,
			error: null
		};
	}
	const get = (endpoint) => (options, fetchOptions) => request(endpoint, {
		...fetchOptions,
		...options,
		...options?.fetchOptions,
		method: "GET"
	});
	const postOptional = (endpoint) => (input, options) => {
		const { fetchOptions, ...body } = input ?? {};
		return request(endpoint, {
			...options,
			...fetchOptions,
			method: "POST",
			body
		});
	};
	const post = (endpoint) => postOptional(endpoint);
	const getSession = async (input, fetchOptions) => {
		const options = {
			...fetchOptions,
			...input,
			...input?.fetchOptions
		};
		let result = await request("get-session", options);
		if (result.data?.needsRefresh && !options?.query?.disableRefresh && !options?.signal?.aborted) {
			const refreshed = await request("get-session", {
				...options,
				method: "POST"
			});
			if (refreshed.error?.code !== "NETWORK_ERROR") result = refreshed;
		}
		if (!result.data) return result;
		if (result.data.session === null && result.data.user === null) return {
			data: null,
			error: null
		};
		if (typeof result.data.session?.id !== "string" || typeof result.data.user?.id !== "string") return {
			data: null,
			error: {
				code: "INVALID_RESPONSE",
				status: 200,
				statusText: "OK",
				message: "AllAuth returned an unreadable session."
			}
		};
		return result;
	};
	const enroll = "organization/enrollment";
	const keys = "organization/access-keys";
	const organization = {
		/** Discover offers for a verified domain and manage membership requests. */
		enrollment: {
			discover: () => post(enroll)({ action: "discover" }),
			profile: (organizationId) => post(enroll)({
				action: "profile",
				organizationId
			}),
			accept: (organizationId) => post(enroll)({
				action: "accept",
				organizationId
			}),
			request: (organizationId) => post(enroll)({
				action: "request",
				organizationId
			}),
			withdraw: (organizationId) => post(enroll)({
				action: "withdraw",
				organizationId
			}),
			queue: (organizationId, offset = 0) => post(enroll)({
				action: "queue",
				organizationId,
				offset
			}),
			review: (organizationId, requestId, decision) => post(enroll)({
				action: "review",
				organizationId,
				requestId,
				decision
			})
		},
		/** Manage organization credentials as the current user. Create and rotate return the secret once. */
		accessKeys: {
			list: (organizationId) => post(keys)({
				action: "list",
				organizationId
			}),
			create: (input) => post(keys)({
				...input,
				action: "create"
			}),
			rotate: (input) => post(keys)({
				...input,
				action: "rotate"
			}),
			revoke: (organizationId, id) => post(keys)({
				organizationId,
				id,
				action: "revoke"
			})
		},
		list: get("organization/list"),
		getFullOrganization: get("organization/get-full-organization"),
		getActiveMember: get("organization/get-active-member"),
		getActiveMemberRole: get("organization/get-active-member-role"),
		getInvitation: get("organization/get-invitation"),
		listInvitations: get("organization/list-invitations"),
		listUserInvitations: get("organization/list-user-invitations"),
		listMembers: get("organization/list-members"),
		listRoles: get("organization/list-roles"),
		getRole: get("organization/get-role"),
		listTeams: get("organization/list-teams"),
		listUserTeams: get("organization/list-user-teams"),
		listTeamMembers: get("organization/list-team-members"),
		checkSlug: post("organization/check-slug"),
		hasPermission: post("organization/has-permission"),
		/** Join an open managed organization as the signed-in, verified user. */
		joinManaged: post("organization/join-managed"),
		create: post("organization/create"),
		update: post("organization/update"),
		delete: post("organization/delete"),
		setActive: postOptional("organization/set-active"),
		inviteMember: post("organization/invite-member"),
		acceptInvitation: post("organization/accept-invitation"),
		rejectInvitation: post("organization/reject-invitation"),
		cancelInvitation: post("organization/cancel-invitation"),
		updateMemberRole: post("organization/update-member-role"),
		removeMember: post("organization/remove-member"),
		leave: post("organization/leave"),
		createTeam: post("organization/create-team"),
		updateTeam: post("organization/update-team"),
		removeTeam: post("organization/remove-team"),
		setActiveTeam: postOptional("organization/set-active-team"),
		addTeamMember: post("organization/add-team-member"),
		removeTeamMember: post("organization/remove-team-member"),
		createRole: post("organization/create-role"),
		updateRole: post("organization/update-role"),
		deleteRole: post("organization/delete-role")
	};
	const organizations = createClientQuery(organization.list);
	const activeOrganization = createClientQuery(organization.getFullOrganization);
	const activeMember = createClientQuery(organization.getActiveMember);
	const activeMemberRole = createClientQuery(organization.getActiveMemberRole);
	const listPasskeys = get("passkey/list-user-passkeys");
	const passkeys = createClientQuery(listPasskeys);
	const session = createClientQuery(getSession, (previous, current) => {
		if (previous && previous.user.id !== current?.user.id) invalidateIdentity(false);
	}, (refresh) => listenForSessionUpdates(path, refresh, () => invalidateIdentity(true)));
	let organizationRevision = 0;
	const observers = /* @__PURE__ */ new Set();
	function observeOrganization(listener) {
		observers.add(listener);
		return () => {
			observers.delete(listener);
		};
	}
	function invalidateActiveOrganization(clear = false) {
		organizationRevision++;
		for (const listener of observers) listener();
		activeOrganization.invalidate(clear);
		activeMember.invalidate(clear);
		activeMemberRole.invalidate(clear);
	}
	function invalidateIdentity(includeSession) {
		if (includeSession) session.invalidate(true);
		organizations.invalidate(true);
		invalidateActiveOrganization(true);
		passkeys.invalidate(true);
	}
	function broadcastSessionChange() {
		if (typeof window === "undefined") return;
		try {
			window.localStorage.setItem(`allauth:session:${path}`, String(Date.now()));
		} catch {}
	}
	function invalidateAfterSuccess(endpoint, method, data) {
		if (data?.twoFactorRedirect === true || data?.sessionTaskRedirect === true) return;
		if (endpoint.startsWith("session-tasks/") && (!record(data?.session)?.id || !record(data?.user)?.id)) return;
		if (endpoint === "organization/access-keys" || endpoint === "organization/enrollment" && !data?.member) return;
		if (identityActions.has(endpoint)) {
			invalidateIdentity(true);
			broadcastSessionChange();
			return;
		}
		if (sessionActions.has(endpoint) || endpoint.startsWith("two-factor/") || endpoint === "passkey/verify-registration" && data?.session) {
			session.invalidate();
			broadcastSessionChange();
		}
		if (method === "POST" && endpoint.startsWith("organization/") && endpoint !== "organization/has-permission" && endpoint !== "organization/check-slug") invalidateActiveOrganization(sessionActions.has(endpoint));
		if (organizationListActions.has(endpoint)) organizations.invalidate();
		if (passkeyListActions.has(endpoint)) passkeys.invalidate();
	}
	const ceremonies = createPasskeyActions(request);
	return {
		getSession,
		/** Resume pending sign-in. Only a final session and user complete the flow. */
		sessionTasks: {
			status: postOptional("session-tasks/status"),
			/** Prove possession of the already enrolled phone. More steps can follow. */
			verifySms: post("session-tasks/verify-sms"),
			selectOrganization: post("session-tasks/select-organization"),
			startMfa: postOptional("session-tasks/start-mfa"),
			verifyMfa: post("session-tasks/verify-mfa"),
			cancel: postOptional("session-tasks/cancel")
		},
		/** Manage verified secondary addresses. Successful verification can change the primary address. */
		profileEmails: {
			list: get("profile/emails"),
			request: post("profile/emails/request"),
			verify: post("profile/emails/verify")
		},
		/** Use the current browser session to manage remembered devices or verify credentials again. */
		sessionSecurity: {
			devices: postOptional("session/devices"),
			forgetDevice: post("session/forget-device"),
			reverify: post("session/reverify")
		},
		/** Issue a short-lived token for a configured application audience. Keep the result in memory. */
		issueTemplateToken: post("jwt-templates/issue"),
		/** Present the exact requested capabilities for an explicit owner decision. */
		agentTasks: {
			list: get("agent/tasks"),
			decide: post("agent/tasks/decide"),
			revoke: post("agent/tasks/revoke")
		},
		/** Switch between verified browser accounts without reading their credentials. */
		deviceAccounts: {
			list: get("sdk/device-accounts"),
			switch: post("sdk/device-accounts/switch"),
			remove: post("sdk/device-accounts/remove")
		},
		/** Submit a waitlist request or record explicit acceptance of the displayed terms. */
		registration: {
			request: post("registration/request"),
			accept: post("registration/accept")
		},
		/** Observe the session while this page is active. Returns a cleanup function. */
		subscribeSession(listener) {
			const previous = session.read();
			const unsubscribe = session.subscribe(() => listener(session.read()));
			if (previous === session.read()) listener(previous);
			return unsubscribe;
		},
		useSession: () => useStore(session.subscribe, session.read, session.readServer),
		useListOrganizations: () => useStore(organizations.subscribe, organizations.read, organizations.readServer),
		useActiveOrganization: () => useStore(activeOrganization.subscribe, activeOrganization.read, activeOrganization.readServer),
		useActiveMember: () => useStore(activeMember.subscribe, activeMember.read, activeMember.readServer),
		useActiveMemberRole: () => useStore(activeMemberRole.subscribe, activeMemberRole.read, activeMemberRole.readServer),
		/** Recheck permission displays after local organization or role changes. */
		useOrganizationRevision: () => useStore(observeOrganization, () => organizationRevision, () => 0),
		useListPasskeys: () => useStore(passkeys.subscribe, passkeys.read, passkeys.readServer),
		phone: {
			status: postOptional("phone-number/status"),
			sendCode: post("phone-number/send-otp"),
			/** Confirm the phone before requesting the sign-up email code. */
			confirmSignUp: post("phone-number/confirm-sign-up"),
			verify: post("phone-number/verify"),
			remove: postOptional("phone-number/remove")
		},
		signIn: {
			phone: post("sign-in/phone-number"),
			email: post("sign-in/email"),
			username: post("sign-in/username"),
			anonymous: postOptional("sign-in/anonymous"),
			emailOtp: post("sign-in/email-otp"),
			magicLink: post("sign-in/magic-link"),
			/** Begin enterprise OIDC using the primary application's signed callback. */
			sso: (input, options) => {
				const { fetchOptions, ...body } = input;
				return request("sign-in/sso", {
					...options,
					...fetchOptions,
					method: "POST",
					body: {
						...body,
						providerType: "oidc",
						sdkProxy: true
					}
				});
			},
			social: post("sign-in/social"),
			passkey: ceremonies.signInPasskey
		},
		signUp: {
			/** Complete registration with the verified phone intent and the separate email code. */
			phone: post("sign-up/phone-number"),
			email: post("sign-up/email")
		},
		signOut: postOptional("sign-out"),
		requestPasswordReset: post("request-password-reset"),
		resetPassword: post("reset-password"),
		updateUser: post("update-user"),
		changePassword: post("change-password"),
		setPassword: post("set-password"),
		changeEmail: post("change-email"),
		deleteUser: post("delete-user"),
		listAccounts: get("list-accounts"),
		linkSocial: post("link-social"),
		unlinkAccount: post("unlink-account"),
		isUsernameAvailable: post("is-username-available"),
		deleteAnonymousUser: postOptional("delete-anonymous-user"),
		sendVerificationEmail: post("send-verification-email"),
		verifyEmail: get("verify-email"),
		emailOtp: {
			sendVerificationOtp: post("email-otp/send-verification-otp"),
			checkVerificationOtp: post("email-otp/check-verification-otp"),
			verifyEmail: post("email-otp/verify-email"),
			requestPasswordReset: post("email-otp/request-password-reset"),
			resetPassword: post("email-otp/reset-password"),
			requestEmailChange: post("email-otp/request-email-change"),
			changeEmail: post("email-otp/change-email")
		},
		organization: {
			...organization,
			/** Bind reads to one tab's organisation without changing the session's active organisation. */
			forTab(organizationId) {
				if (typeof organizationId !== "string" || !organizationId.trim() || organizationId.trim() !== organizationId) throw new TypeError("Provide an explicit organization ID.");
				const query = { organizationId };
				return Object.freeze({
					organizationId,
					getMemberRole: () => organization.getActiveMemberRole({ query }),
					hasPermission: (permissions) => organization.hasPermission({
						organizationId,
						permissions
					}),
					profile: () => organization.enrollment.profile(organizationId),
					listMembers: ({ limit, offset } = {}) => organization.listMembers({ query: {
						organizationId,
						limit,
						offset
					} }),
					listTeams: () => organization.listTeams({ query }),
					listRoles: () => organization.listRoles({ query }),
					listInvitations: () => organization.listInvitations({ query })
				});
			}
		},
		twoFactor: {
			enable: post("two-factor/enable"),
			disable: post("two-factor/disable"),
			verifyTotp: post("two-factor/verify-totp"),
			verifyBackupCode: post("two-factor/verify-backup-code"),
			generateBackupCodes: post("two-factor/generate-backup-codes"),
			getTotpUri: post("two-factor/get-totp-uri")
		},
		passkey: {
			addPasskey: ceremonies.addPasskey,
			deletePasskey: post("passkey/delete-passkey"),
			updatePasskey: post("passkey/update-passkey"),
			listUserPasskeys: listPasskeys
		}
	};
}
// sdk/oauth-popup.ts
async function waitForReturn(popup, completion) {
	const deadline = Date.now() + 6e5;
	while (Date.now() < deadline) {
		if (popup.closed) throw new Error("The sign-in window closed. Please try again in this tab.");
		let current;
		try {
			current = popup.location.href;
		} catch {}
		if (current === completion.href) return;
		if (current?.startsWith(completion.href + "&error=")) throw new Error("Sign-in could not be completed.");
		await new Promise((resolve) => setTimeout(resolve, 200));
	}
	throw new Error("The sign-in window timed out. Please try again.");
}
/** Call directly from a user gesture. A blocked popup falls back to full-page sign-in. */
async function signInWithPopup(client, input, basePath) {
	const origin = window.location.origin;
	const destination = new URL(input.callbackURL, origin);
	if (destination.origin !== origin || destination.username || destination.password) throw new Error("The sign-in destination must be in this app.");
	const completion = new URL(proxyBasePath(basePath) + "/popup-return", origin);
	completion.searchParams.set("attempt", crypto.randomUUID());
	const popup = window.open("", "_blank", "popup,width=520,height=680");
	if (!popup) {
		const result = await client.signIn.social({
			provider: input.provider,
			callbackURL: destination.href
		});
		if (result.error || !result.data?.redirect) throw result.error ?? /* @__PURE__ */ new Error("Sign-in could not be started.");
		return;
	}
	try {
		popup.opener = null;
		const response = await client.signIn.social({
			provider: input.provider,
			disableRedirect: true,
			callbackURL: completion.href,
			errorCallbackURL: completion.href
		});
		if (response.error || !response.data?.url) throw response.error ?? /* @__PURE__ */ new Error("Sign-in could not be started.");
		const authorization = new URL(response.data.url);
		if (authorization.username || authorization.password || authorization.protocol !== "https:" && !(authorization.protocol === "http:" && [
			"localhost",
			"127.0.0.1",
			"[::1]"
		].includes(authorization.hostname))) throw new Error("Invalid sign-in URL.");
		popup.location.replace(authorization.href);
		await waitForReturn(popup, completion);
		const result = await client.getSession({ query: { disableCookieCache: true } });
		if (result.error || !result.data?.session?.id) throw new Error("Your session could not be confirmed. Please try again.");
		window.location.assign(destination.href);
	} finally {
		popup.close();
	}
}
// sdk/tenant-billing.ts
/** Signed-in browser client. Billing subjects are derived from the current session and organization membership. */
function createTenantBillingClient(basePath = "/api/allauth") {
	if (!/^\/[\w-]+(?:\/[\w-]+)*\/?$/.test(basePath)) throw new Error("Use a local AllAuth proxy path.");
	const path = basePath.replace(/\/$/, "") + "/sdk/tenant-billing";
	async function send(action, params = {}) {
		const response = await fetch(path, {
			method: "POST",
			credentials: "same-origin",
			cache: "no-store",
			redirect: "error",
			headers: {
				"content-type": "application/json",
				accept: "application/json"
			},
			body: JSON.stringify({
				...params,
				action
			})
		});
		const data = await response.json();
		if (!response.ok || !data || typeof data !== "object") throw new Error("Billing is unavailable. Check your session and try again.");
		return data;
	}
	return {
		state: (scope = {}) => send("state", scope),
		refresh: (scope = {}) => send("refresh", scope),
		checkout: (plan, scope = {}) => send("checkout", {
			...scope,
			plan
		}),
		portal: (scope = {}) => send("portal", scope),
		check: (feature, scope = {}) => send("check", {
			...scope,
			feature
		}),
		/** Call after verification only when the user has opted in to conversion attribution. */
		trackSignup: (input) => send("lead", input)
	};
}
// sdk-js/index.ts
/** Use in the browser after hydration. No network traffic starts until the first request or subscription. */
function createAllAuthClient(options = {}) {
	if (typeof window === "undefined") throw new Error("Create an AllAuth browser client only after the page has loaded.");
	const { basePath = "/api/allauth", onTwoFactorRedirect = () => {} } = options;
	const { useSession, useListOrganizations, useActiveOrganization, useActiveMember, useActiveMemberRole, useListPasskeys, ...client } = createBrowserClient(basePath, onTwoFactorRedirect, void 0, void 0, options.onSessionTaskRedirect);
	return {
		...client,
		billing: createTenantBillingClient(basePath),
		/** Invoke from a click handler to let the browser open the provider window. */
		signInWithPopup: (input) => signInWithPopup(client, input, basePath)
	};
}
export { appCallback, appPath, createAllAuthClient };
