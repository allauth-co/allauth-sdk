import * as _$_simplewebauthn_browser0 from "@simplewebauthn/browser";

//#region sdk-js/dist/index.d.ts
//#region sdk/client-query.d.ts
/** A safe, public error returned by the app's AllAuth proxy. */
type AllAuthClientError$1 = {
  code?: string;
  message: string;
  status: number;
  statusText: string;
  retryAfter?: string;
};
type ClientResult$1<T> = {
  data: T | null;
  error: null;
} | {
  data: null;
  error: AllAuthClientError$1;
};
type QueryState$1<T, Q> = {
  data: T | null;
  error: AllAuthClientError$1 | null;
  isPending: boolean;
  isRefetching: boolean;
  refetch: (options?: {
    query?: Q;
  }) => Promise<void>;
}; //#endregion
//#region sdk/client-passkeys.d.ts
//#endregion
//#region sdk/client-core.d.ts
/** JSON attributes chosen by an application for display to its users. */
type AllAuthPublicMetadata$1 = null | boolean | number | string | AllAuthPublicMetadata$1[] | {
  [key: string]: AllAuthPublicMetadata$1;
};
/** The user returned by the cookie-only AllAuth API. */
type AllAuthUser$1 = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  username?: string | null;
  displayUsername?: string | null;
  isAnonymous?: boolean | null; /** Application-owned public attributes. Private metadata is never exposed. */
  publicMetadata?: AllAuthPublicMetadata$1;
  image?: string | null;
  twoFactorEnabled?: boolean | null;
  createdAt?: string;
  updatedAt?: string;
};
/** Session details without a browser-readable session credential. */
type AllAuthSession$1 = {
  user: AllAuthUser$1;
  session: {
    id: string;
    userId: string;
    createdAt: string;
    updatedAt: string;
    expiresAt: string;
    activeOrganizationId?: string | null;
    activeTeamId?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
  };
};
type AllAuthOrganization$1 = {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  createdAt?: string;
  metadata?: unknown;
};
type AllAuthOrganizationMember$1 = {
  id: string;
  userId: string;
  organizationId: string;
  role: string;
  createdAt?: string;
};
type AllAuthInvitation$1 = {
  id: string;
  organizationId: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  inviterId?: string;
  teamId?: string | null;
};
type AllAuthTeam$1 = {
  id: string;
  organizationId: string;
  name: string;
  createdAt?: string;
  updatedAt?: string | null;
};
type AllAuthTeamMember$1 = {
  id: string;
  teamId: string;
  userId: string;
  createdAt?: string;
};
type AllAuthOrganizationRole$1 = {
  id: string;
  organizationId: string;
  role: string;
  permission: Record<string, string[]>;
  createdAt?: string;
  updatedAt?: string | null;
};
type AllAuthPermissions$1 = Record<string, readonly string[]>;
type SessionQuery$1 = {
  disableCookieCache?: boolean;
  disableRefresh?: boolean;
};
/** Latest session data, loading flags and any error reported by the signed proxy. */
type AllAuthSessionState$1 = QueryState$1<AllAuthSession$1, SessionQuery$1>; //#endregion
//#region sdk/tenant-billing.d.ts
type TenantBillingState$1 = {
  enabled: false;
} | {
  enabled: true;
  status: string;
  active: boolean;
  canManage: boolean;
  canCheckout: boolean;
  canOpenPortal: boolean;
  plans: {
    code: string;
    label: string;
  }[];
  plan: string | null;
  periodEnd: string | null;
  checkedAt: string | null;
};
type TenantBillingScope$1 = {
  organizationId?: string;
}; //#endregion
//#region sdk/helpers.d.ts
/** Redirects stay within the embedding app, including after an OAuth callback. */
//#endregion
//#region sdk/client-query.d.ts
/** A safe, public error returned by the app's AllAuth proxy. */
type AllAuthClientError = {
  code?: string;
  message: string;
  status: number;
  statusText: string;
  retryAfter?: string;
};
type ClientResult<T> = {
  data: T | null;
  error: null;
} | {
  data: null;
  error: AllAuthClientError;
};
type ClientQuery = Readonly<Record<string, string | number | boolean | undefined>>;
type ClientQueryOptions<Q = ClientQuery> = {
  query?: Q;
  headers?: HeadersInit;
  signal?: AbortSignal;
};
type QueryState<T, Q> = {
  data: T | null;
  error: AllAuthClientError | null;
  isPending: boolean;
  isRefetching: boolean;
  refetch: (options?: {
    query?: Q;
  }) => Promise<void>;
};
//#endregion
//#region sdk/client-passkeys.d.ts
type AllAuthPasskey = {
  id: string;
  name?: string | null;
  publicKey: string;
  userId: string;
  credentialID: string;
  counter: number;
  deviceType: string;
  backedUp: boolean;
  transports?: string | null;
  createdAt?: string | null;
  aaguid?: string | null;
};
//#endregion
//#region sdk/client-core.d.ts
/** JSON attributes chosen by an application for display to its users. */
type AllAuthPublicMetadata = null | boolean | number | string | AllAuthPublicMetadata[] | {
  [key: string]: AllAuthPublicMetadata;
};
/** The user returned by the cookie-only AllAuth API. */
type AllAuthUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  username?: string | null;
  displayUsername?: string | null;
  isAnonymous?: boolean | null; /** Application-owned public attributes. Private metadata is never exposed. */
  publicMetadata?: AllAuthPublicMetadata;
  image?: string | null;
  twoFactorEnabled?: boolean | null;
  createdAt?: string;
  updatedAt?: string;
};
/** Session details without a browser-readable session credential. */
type AllAuthSession = {
  user: AllAuthUser;
  session: {
    id: string;
    userId: string;
    createdAt: string;
    updatedAt: string;
    expiresAt: string;
    activeOrganizationId?: string | null;
    activeTeamId?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
  };
};
type AllAuthOrganization = {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  createdAt?: string;
  metadata?: unknown;
};
type AllAuthOrganizationMember = {
  id: string;
  userId: string;
  organizationId: string;
  role: string;
  createdAt?: string;
};
type AllAuthInvitation = {
  id: string;
  organizationId: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  inviterId?: string;
  teamId?: string | null;
};
type AllAuthTeam = {
  id: string;
  organizationId: string;
  name: string;
  createdAt?: string;
  updatedAt?: string | null;
};
type AllAuthTeamMember = {
  id: string;
  teamId: string;
  userId: string;
  createdAt?: string;
};
type AllAuthOrganizationRole = {
  id: string;
  organizationId: string;
  role: string;
  permission: Record<string, string[]>;
  createdAt?: string;
  updatedAt?: string | null;
};
type AllAuthPermissions = Record<string, readonly string[]>;
type SessionQuery = {
  disableCookieCache?: boolean;
  disableRefresh?: boolean;
};
/** Latest session data, loading flags and any error reported by the signed proxy. */
type AllAuthSessionState = QueryState<AllAuthSession, SessionQuery>;
//#endregion
//#region sdk/tenant-billing.d.ts
type TenantBillingState = {
  enabled: false;
} | {
  enabled: true;
  status: string;
  active: boolean;
  canManage: boolean;
  canCheckout: boolean;
  canOpenPortal: boolean;
  plans: {
    code: string;
    label: string;
  }[];
  plan: string | null;
  periodEnd: string | null;
  checkedAt: string | null;
};
type TenantBillingScope = {
  organizationId?: string;
};
//#endregion
//#region sdk/helpers.d.ts
/** Redirects stay within the embedding app, including after an OAuth callback. */
declare function appPath(value?: string): string;
/** Produces the absolute same-origin callback required by the auth service. */
declare function appCallback(value: string, origin: string): string;
//#endregion
//#region sdk-js/index.d.ts
/** Configure a single same-origin application proxy. Credentials belong on the server. */
interface AllAuthBrowserOptions {
  basePath?: string;
  onTwoFactorRedirect?: (methods?: string[]) => void;
}
/** Use in the browser after hydration. No network traffic starts until the first request or subscription. */
declare function createAllAuthClient(options?: AllAuthBrowserOptions): {
  billing: {
    state: (scope?: TenantBillingScope$1) => Promise<TenantBillingState$1>;
    refresh: (scope?: TenantBillingScope$1) => Promise<TenantBillingState$1>;
    checkout: (plan: string, scope?: TenantBillingScope$1) => Promise<{
      url: string | null;
    }>;
    portal: (scope?: TenantBillingScope$1) => Promise<{
      url: string;
    }>;
    check: (feature: string, scope?: TenantBillingScope$1) => Promise<{
      allowed: boolean;
    }>;
    trackSignup: (input: {
      clickId: string;
      consent: true;
    }) => Promise<{
      queued: boolean;
    }>;
  }; /** Invoke from a click handler to let the browser open the provider window. */
  signInWithPopup: (input: {
    provider: string;
    callbackURL: string;
  }) => Promise<void>;
  getSession: (input?: ClientQueryOptions<{
    disableCookieCache?: boolean;
    disableRefresh?: boolean;
  }> & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, fetchOptions?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<AllAuthSession$1>>;
  subscribeSession(listener: (state: AllAuthSessionState$1) => void): () => void;
  useOrganizationRevision: () => number;
  phone: {
    status: (input?: (Record<never, never> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      sms: boolean;
      suffix: string | null;
      challenge: boolean;
      siteKey: string | null;
    }>>;
    sendCode: (input: {
      phone: string;
      purpose: "sign-in" | "enroll";
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      id: string;
    }>>;
    verify: (input: {
      id: string;
      code: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      status: boolean;
    }>>;
    remove: (input?: (Record<never, never> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      status: boolean;
    }>>;
  };
  signIn: {
    phone: (input: {
      id: string;
      code: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      url?: string;
      redirect?: boolean;
    } & {
      user?: AllAuthUser$1;
      twoFactorRedirect?: boolean;
      twoFactorMethods?: string[];
    }>>;
    email: (input: {
      email: string;
      password: string;
      callbackURL?: string;
      rememberMe?: boolean;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      url?: string;
      redirect?: boolean;
    } & {
      user?: AllAuthUser$1;
      twoFactorRedirect?: boolean;
      twoFactorMethods?: string[];
    }>>;
    username: (input: {
      username: string;
      password: string;
      callbackURL?: string;
      rememberMe?: boolean;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      url?: string;
      redirect?: boolean;
    } & {
      user?: AllAuthUser$1;
      twoFactorRedirect?: boolean;
      twoFactorMethods?: string[];
    }>>;
    anonymous: (input?: (Record<never, never> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      url?: string;
      redirect?: boolean;
    } & {
      user?: AllAuthUser$1;
      twoFactorRedirect?: boolean;
      twoFactorMethods?: string[];
    }>>;
    emailOtp: (input: {
      email: string;
      otp: string;
      name?: string;
      image?: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      url?: string;
      redirect?: boolean;
    } & {
      user?: AllAuthUser$1;
      twoFactorRedirect?: boolean;
      twoFactorMethods?: string[];
    }>>;
    magicLink: (input: {
      email: string;
      name?: string;
      callbackURL?: string;
      newUserCallbackURL?: string;
      errorCallbackURL?: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      status: boolean;
    }>>;
    sso: (input: {
      email: string;
      callbackURL: string;
      newUserCallbackURL?: string;
      errorCallbackURL?: string;
      requestSignUp?: boolean;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      url?: string;
      redirect?: boolean;
    }>>;
    social: (input: {
      provider: string;
      callbackURL?: string;
      newUserCallbackURL?: string;
      errorCallbackURL?: string;
      disableRedirect?: boolean;
      scopes?: string[];
      loginHint?: string;
      requestSignUp?: boolean;
      additionalData?: Record<string, unknown>;
      additionalParams?: Record<string, string>;
      idToken?: {
        token: string;
        nonce?: string;
        accessToken?: string;
        refreshToken?: string;
        expiresAt?: number;
      };
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      url?: string;
      redirect?: boolean;
    } & {
      user?: AllAuthUser$1;
      twoFactorRedirect?: boolean;
      twoFactorMethods?: string[];
    }>>;
    passkey: (options?: ({
      extensions?: _$_simplewebauthn_browser0.PublicKeyCredentialCreationOptionsJSON["extensions"];
      returnWebAuthnResponse?: boolean;
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    } & {
      autoFill?: boolean;
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<({
      data: null;
      error: AllAuthClientError$1;
    } & {
      webauthn?: {
        response: _$_simplewebauthn_browser0.AuthenticationResponseJSON;
        clientExtensionResults: _$_simplewebauthn_browser0.AuthenticationExtensionsClientOutputs;
      } | undefined;
    }) | ({
      data: ({
        url?: string;
        redirect?: boolean;
      } & {
        user?: AllAuthUser$1;
        twoFactorRedirect?: boolean;
        twoFactorMethods?: string[];
      } & Partial<AllAuthSession$1>) | null;
      error: null;
    } & {
      webauthn?: {
        response: _$_simplewebauthn_browser0.AuthenticationResponseJSON;
        clientExtensionResults: _$_simplewebauthn_browser0.AuthenticationExtensionsClientOutputs;
      } | undefined;
    }) | {
      data: null;
      error: AllAuthClientError$1 | null;
    }>;
  };
  signUp: {
    email: (input: {
      name: string;
      email: string;
      password: string;
      image?: string;
      callbackURL?: string;
      rememberMe?: boolean;
      username?: string;
      displayUsername?: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      user: AllAuthUser$1;
    }>>;
  };
  signOut: (input?: (Record<never, never> & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }) | undefined, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    success: boolean;
  }>>;
  requestPasswordReset: (input: {
    email: string;
    redirectTo?: string;
  } & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    status: boolean;
  } & {
    message?: string;
  }>>;
  resetPassword: (input: {
    newPassword: string;
    token?: string;
  } & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    status: boolean;
  }>>;
  updateUser: (input: {
    name?: string;
    image?: string | null;
    username?: string;
    displayUsername?: string;
  } & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    status: boolean;
  }>>;
  changePassword: (input: {
    newPassword: string;
    currentPassword: string;
    revokeOtherSessions?: boolean;
  } & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    user: AllAuthUser$1;
  }>>;
  setPassword: (input: {
    newPassword: string;
  } & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    status: boolean;
  }>>;
  changeEmail: (input: {
    newEmail: string;
    callbackURL?: string;
  } & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    status: boolean;
  }>>;
  deleteUser: (input: {
    callbackURL?: string;
    password?: string;
    token?: string;
  } & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    status: boolean;
  } & {
    message?: string;
  }>>;
  listAccounts: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }) | undefined, fetchOptions?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    id: string;
    providerId: string;
    accountId: string;
    scopes?: string[];
  }[]>>;
  linkSocial: (input: {
    provider: string;
    callbackURL?: string;
    newUserCallbackURL?: string;
    errorCallbackURL?: string;
    disableRedirect?: boolean;
    scopes?: string[];
    loginHint?: string;
    requestSignUp?: boolean;
    additionalData?: Record<string, unknown>;
    additionalParams?: Record<string, string>;
    idToken?: {
      token: string;
      nonce?: string;
      accessToken?: string;
      refreshToken?: string;
      expiresAt?: number;
    };
  } & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    url?: string;
    redirect?: boolean;
  } & {
    user?: AllAuthUser$1;
    twoFactorRedirect?: boolean;
    twoFactorMethods?: string[];
  }>>;
  unlinkAccount: (input: {
    providerId: string;
    accountId?: string;
  } & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    status: boolean;
  }>>;
  isUsernameAvailable: (input: {
    username: string;
  } & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    available: boolean;
  }>>;
  deleteAnonymousUser: (input?: (Record<never, never> & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }) | undefined, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    status: boolean;
  }>>;
  sendVerificationEmail: (input: {
    email: string;
    callbackURL?: string;
  } & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    status: boolean;
  }>>;
  verifyEmail: (options?: (ClientQueryOptions<{
    token: string;
    callbackURL?: string;
  }> & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }) | undefined, fetchOptions?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult$1<{
    url?: string;
    redirect?: boolean;
  } & {
    user: AllAuthUser$1 | null;
    status: boolean;
  }>>;
  emailOtp: {
    sendVerificationOtp: (input: {
      email: string;
      type: "sign-in" | "change-email" | "email-verification" | "forget-password";
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      success: boolean;
    }>>;
    checkVerificationOtp: (input: {
      email: string;
      otp: string;
      type: "sign-in" | "change-email" | "email-verification" | "forget-password";
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      success: boolean;
    }>>;
    verifyEmail: (input: {
      email: string;
      otp: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      url?: string;
      redirect?: boolean;
    } & {
      user?: AllAuthUser$1;
      twoFactorRedirect?: boolean;
      twoFactorMethods?: string[];
    }>>;
    requestPasswordReset: (input: {
      email: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      success: boolean;
    }>>;
    resetPassword: (input: {
      email: string;
      otp: string;
      password: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      success: boolean;
    }>>;
    requestEmailChange: (input: {
      newEmail: string;
      otp?: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      success: boolean;
    }>>;
    changeEmail: (input: {
      newEmail: string;
      otp: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      success: boolean;
    }>>;
  };
  organization: {
    list: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthOrganization$1[]>>;
    getFullOrganization: (options?: (ClientQueryOptions<{
      organizationId?: string;
    } & {
      organizationSlug?: string;
      membersLimit?: number;
    }> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthOrganization$1 & {
      members: AllAuthOrganizationMember$1[];
      invitations: AllAuthInvitation$1[];
      teams: AllAuthTeam$1[];
    }>>;
    getActiveMember: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthOrganizationMember$1>>;
    getActiveMemberRole: (options?: (ClientQueryOptions<{
      organizationId?: string;
    } & {
      organizationSlug?: string;
      userId?: string;
    }> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      role: string;
    }>>;
    getInvitation: (options?: (ClientQueryOptions<{
      id: string;
    }> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthInvitation$1 & {
      organizationName: string;
      organizationSlug: string;
      inviterEmail: string;
    }>>;
    listInvitations: (options?: (ClientQueryOptions<{
      organizationId?: string;
    }> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthInvitation$1[]>>;
    listUserInvitations: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<(AllAuthInvitation$1 & {
      organizationName: string;
      organizationSlug?: string;
      inviterEmail?: string;
    })[]>>;
    listMembers: (options?: (ClientQueryOptions<{
      organizationId?: string;
    } & {
      organizationSlug?: string;
      limit?: number | string;
      offset?: number | string;
      sortBy?: string;
      sortDirection?: "asc" | "desc";
      filterField?: string;
      filterOperator?: string;
      filterValue?: string | number | boolean;
    }> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      members: (AllAuthOrganizationMember$1 & {
        user: Pick<AllAuthUser$1, "id" | "name" | "email" | "image">;
      })[];
      total: number;
    }>>;
    listRoles: (options?: (ClientQueryOptions<{
      organizationId?: string;
    }> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthOrganizationRole$1[]>>;
    getRole: (options?: (ClientQueryOptions<{
      organizationId?: string;
    } & ({
      roleId: string;
      roleName?: never;
    } | {
      roleName: string;
      roleId?: never;
    })> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthOrganizationRole$1>>;
    listTeams: (options?: (ClientQueryOptions<{
      organizationId?: string;
    }> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthTeam$1[]>>;
    listUserTeams: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthTeam$1[]>>;
    listTeamMembers: (options?: (ClientQueryOptions<{
      teamId?: string;
    }> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthTeamMember$1[]>>;
    checkSlug: (input: {
      slug: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      status: boolean;
    }>>;
    hasPermission: (input: {
      organizationId?: string;
    } & {
      permissions: AllAuthPermissions$1;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      success: boolean;
      error?: string | null;
    }>>;
    joinManaged: (input: {
      organizationId: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      member: AllAuthOrganizationMember$1;
    }>>;
    create: (input: {
      name: string;
      slug: string;
      logo?: string;
      metadata?: Record<string, unknown>;
      keepCurrentActiveOrganization?: boolean;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthOrganization$1 & {
      members: AllAuthOrganizationMember$1[];
    }>>;
    update: (input: {
      organizationId?: string;
    } & {
      data: Partial<Pick<AllAuthOrganization$1, "name" | "slug" | "logo" | "metadata">>;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthOrganization$1>>;
    delete: (input: {
      organizationId: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthOrganization$1>>;
    setActive: (input?: ({
      organizationId?: string | null;
      organizationSlug?: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthOrganization$1>>;
    inviteMember: (input: {
      organizationId?: string;
    } & {
      email: string;
      role: string | string[];
      resend?: boolean;
      teamId?: string | string[];
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthInvitation$1>>;
    acceptInvitation: (input: {
      invitationId: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      invitation: AllAuthInvitation$1;
      member: AllAuthOrganizationMember$1;
    }>>;
    rejectInvitation: (input: {
      invitationId: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      invitation: AllAuthInvitation$1;
      member: null;
    }>>;
    cancelInvitation: (input: {
      invitationId: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthInvitation$1>>;
    updateMemberRole: (input: {
      organizationId?: string;
    } & {
      memberId: string;
      role: string | string[];
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthOrganizationMember$1>>;
    removeMember: (input: {
      organizationId?: string;
    } & {
      memberIdOrEmail: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      member: AllAuthOrganizationMember$1;
    }>>;
    leave: (input: {
      organizationId: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthOrganizationMember$1>>;
    createTeam: (input: {
      organizationId?: string;
    } & {
      name: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthTeam$1>>;
    updateTeam: (input: {
      organizationId?: string;
    } & {
      teamId: string;
    } & {
      data: {
        name?: string;
        organizationId?: string;
      };
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthTeam$1>>;
    removeTeam: (input: {
      organizationId?: string;
    } & {
      teamId: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      message: string;
    }>>;
    setActiveTeam: (input?: ({
      teamId?: string | null;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthTeam$1>>;
    addTeamMember: (input: {
      organizationId?: string;
    } & {
      teamId: string;
    } & {
      userId: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthTeamMember$1>>;
    removeTeamMember: (input: {
      organizationId?: string;
    } & {
      teamId: string;
    } & {
      userId: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      message: string;
    }>>;
    createRole: (input: {
      organizationId?: string;
    } & {
      role: string;
      permission: AllAuthPermissions$1;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      success: boolean;
      roleData: AllAuthOrganizationRole$1;
      statements: AllAuthPermissions$1;
    }>>;
    updateRole: (input: ({
      organizationId?: string;
    } & (({
      roleId: string;
      roleName?: never;
    } | {
      roleName: string;
      roleId?: never;
    }) & {
      data: {
        roleName?: string;
        permission?: AllAuthPermissions$1;
      };
    })) & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      success: boolean;
      roleData: AllAuthOrganizationRole$1;
    }>>;
    deleteRole: (input: ({
      organizationId?: string;
    } & ({
      roleId: string;
      roleName?: never;
    } | {
      roleName: string;
      roleId?: never;
    })) & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      success: boolean;
    }>>;
  };
  twoFactor: {
    enable: (input: {
      password?: string;
      issuer?: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      method: string;
      totpURI: string;
      backupCodes: string[];
    }>>;
    disable: (input: {
      password?: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      status: boolean;
    }>>;
    verifyTotp: (input: {
      code: string;
      trustDevice?: boolean;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      url?: string;
      redirect?: boolean;
    } & {
      user?: AllAuthUser$1;
      twoFactorRedirect?: boolean;
      twoFactorMethods?: string[];
    }>>;
    verifyBackupCode: (input: {
      code: string;
      trustDevice?: boolean;
    } & {
      disableSession?: boolean;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      url?: string;
      redirect?: boolean;
    } & {
      user?: AllAuthUser$1;
      twoFactorRedirect?: boolean;
      twoFactorMethods?: string[];
    }>>;
    generateBackupCodes: (input: {
      password?: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      status: boolean;
    } & {
      backupCodes: string[];
    }>>;
    getTotpUri: (input: {
      password?: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      totpURI: string;
    }>>;
  };
  passkey: {
    addPasskey: (options?: ({
      extensions?: _$_simplewebauthn_browser0.PublicKeyCredentialCreationOptionsJSON["extensions"];
      returnWebAuthnResponse?: boolean;
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    } & {
      name?: string;
      authenticatorAttachment?: "platform" | "cross-platform";
      context?: string | null;
      createSession?: boolean;
      useAutoRegister?: boolean;
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<{
      data: (AllAuthPasskey & Partial<{
        url?: string;
        redirect?: boolean;
      } & {
        user?: AllAuthUser$1;
        twoFactorRedirect?: boolean;
        twoFactorMethods?: string[];
      } & Partial<AllAuthSession$1>>) | null;
      error: null;
    } | {
      data: null;
      error: AllAuthClientError$1 | null;
    }>;
    deletePasskey: (input: {
      id: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      status: boolean;
    }>>;
    updatePasskey: (input: {
      id: string;
      name: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<{
      passkey: AllAuthPasskey;
    }>>;
    listUserPasskeys: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult$1<AllAuthPasskey[]>>;
  };
};
/** The framework-independent client returned by createAllAuthClient. */
type AllAuthClient = ReturnType<typeof createAllAuthClient>;
//#endregion
export { AllAuthBrowserOptions, AllAuthClient, type AllAuthClientError, type AllAuthInvitation, type AllAuthOrganization, type AllAuthOrganizationMember, type AllAuthOrganizationRole, type AllAuthPasskey, type AllAuthPermissions, type AllAuthSession, type AllAuthSessionState, type AllAuthTeam, type AllAuthTeamMember, type AllAuthUser, type ClientResult, type TenantBillingScope, type TenantBillingState, appCallback, appPath, createAllAuthClient };