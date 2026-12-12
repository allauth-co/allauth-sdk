import assert from "node:assert/strict";
import test from "node:test";
import {
	AllAuthProvider,
	ForgotPassword,
	ResetPassword,
	SessionTasks,
	SignIn,
	SignUp,
} from "@allauth/react";
import type { AllAuthLocalization } from "@allauth/react/ui";
import {
	AllAuthLocalizationProvider,
	SmsFactor,
	useAllAuthLocalization,
} from "@allauth/react/ui";
import type { ReactNode } from "react";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const capabilities = {
	emailPassword: true,
	google: true,
	apple: true,
	microsoft: true,
	organizations: true,
	twoFactor: true,
	enterpriseSSO: true,
};
function render(
	children: ReactNode,
	localization?: AllAuthLocalization,
	name?: string,
) {
	return renderToStaticMarkup(
		h(AllAuthProvider, {
			children,
			capabilities,
			localization,
			branding: { name },
		}),
	);
}

test("the default markup, explicit titles and English fallback preserve existing sign-in controls", () => {
	const view = h(SignIn, {
		username: true,
		emailOtp: true,
		passkeySignIn: true,
	});
	const plain = render(view);
	assert.equal(plain, render(view, {}));
	assert.match(plain, /aria-label="Sign in"/);
	assert.match(plain, /Welcome back! Please sign in to continue./);
	assert.match(plain, /Email address or username/);
	assert.match(plain, /Continue with email code/);
	assert.match(plain, /Sign in with a passkey/);
	assert.doesNotMatch(plain, / lang=| dir=/);
	for (const locale of ["not a locale", "pl-PL"]) {
		const fallback = render(view, { locale });
		assert.match(fallback, /lang="en"/);
		assert.match(fallback, /aria-label="Sign in"/);
	}
	const explicit = render(
		h(SignIn, { title: "My title", subtitle: "My app" }),
		{ locale: "es" },
	);
	assert.match(explicit, /My title/);
	assert.match(explicit, /My app/);
});

test("regional Spanish localizes provider choices, form labels and accessible names", () => {
	const markup = render(
		h(SignIn, {
			username: true,
			emailOtp: true,
			magicLink: true,
			enterpriseSSO: true,
			passkeySignIn: true,
			signUpUrl: "/register",
		}),
		{ locale: "es-mx" },
		"Example",
	);
	assert.match(markup, /lang="es-MX"/);
	assert.match(markup, /aria-label="Iniciar sesión"/);
	assert.match(markup, /Iniciar sesión en Example/);
	assert.match(markup, /Continuar con Google/);
	assert.match(markup, /Continuar con Apple/);
	assert.match(markup, /Continuar con Microsoft/);
	assert.match(markup, /Continuar con un código por correo/);
	assert.match(markup, /Continuar con un enlace por correo/);
	assert.match(markup, /Continuar con inicio de sesión único empresarial/);
	assert.match(markup, /Correo electrónico o nombre de usuario/);
	assert.match(markup, /href="\/register">Registrarse/);
	assert.doesNotMatch(markup, /Continue with|Sign in|Email address/);
});

test("partial text overrides are escaped, require matching variables and preserve routes", () => {
	const messages = {
		signIn: "<span>Example</span>",
		welcome: "  ",
		continue: "Proceed",
		signInTo: "{name} / {name}",
	};
	const view = h(SignIn, { signUpUrl: "/register" });
	const form = render(view, { locale: "es", messages, direction: "rtl" });
	assert.match(form, /dir="rtl"/);
	assert.match(form, /&lt;span&gt;Example&lt;\/span&gt;/);
	assert.doesNotMatch(form, /<span>Example/);
	assert.match(form, /Inicia sesión para continuar/);
	assert.match(form, /Proceed/);
	assert.match(form, /href="\/register"/);
	assert.match(
		render(view, { locale: "es", messages }, "$& <Company>"),
		/Iniciar sesión en \$&amp; &lt;Company&gt;/,
	);
	assert.match(
		render(view, { messages: { signInTo: "{name} login" } }, "$& <Company>"),
		/\$&amp; &lt;Company&gt; login/,
	);
	assert.match(
		render(view, { messages: { signInTo: "Hello {wrong}" } }, "Example"),
		/Sign in to Example/,
	);
});

test("registration and recovery use the configured rules and translated password controls", () => {
	const options = { locale: "es" };
	const markup = render(h(SignUp, {}), options);
	assert.match(markup, /Crea tu cuenta/);
	assert.match(markup, /aria-label="Mostrar contraseña"/);
	assert.match(markup, /Usa entre 8 y 128 caracteres/);
	assert.match(
		render(h(ForgotPassword, {}), options),
		/Enviar enlace de recuperación/,
	);
	assert.match(render(h(ResetPassword, {}), options), /Confirmar contraseña/);
	const registration = {
		mode: "open" as const,
		terms: { url: "https://app.example/terms", version: "v2" },
	};
	const terms = renderToStaticMarkup(
		h(AllAuthProvider, {
			localization: options,
			capabilities: { ...capabilities, registration },
			children: h(SignUp, {}),
		}),
	);
	assert.match(terms, /Acepto las/);
	assert.match(terms, /href="https:\/\/app.example\/terms"/);
	assert.match(terms, /versión v2/);
	assert.doesNotMatch(terms, /type="password"/);
});

test("pending sign-in, standalone SMS and custom errors use the same provider without exposing inputs", () => {
	const task = render(h(SessionTasks, {}), { locale: "es" });
	assert.match(task, /role="group" aria-label="Completar inicio de sesión"/);
	assert.match(task, /aria-live="polite"/);
	assert.match(task, /Volver a iniciar sesión/);
	const sms = renderToStaticMarkup(
		h(AllAuthLocalizationProvider, {
			localization: { locale: "es" },
			children: h(SmsFactor, {
				basePath: "/api/allauth",
				suffix: "4321",
				complete: () => {},
			}),
		}),
	);
	assert.match(sms, /Cargando opciones de SMS/);
	assert.doesNotMatch(sms, /4321/);
	function Labels() {
		const { t, errorText } = useAllAuthLocalization();
		return h(
			"p",
			null,
			t("phonePrompt", { suffix: "1234" }),
			t("emailPrompt", { email: "a@example.test" }),
			t("saveBackupCodes"),
			errorText({ code: "INVALID_CODE" }, "fallback"),
			errorText({ code: "UNMAPPED" }, "unchanged"),
		);
	}
	const labels = render(h(Labels), {
		locale: "es",
		errors: { INVALID_CODE: "Please retry" },
	});
	assert.match(labels, /terminado en 1234/);
	assert.match(labels, /a@example.test/);
	assert.match(labels, /códigos de recuperación/);
	assert.match(labels, /Please retryunchanged/);
});
