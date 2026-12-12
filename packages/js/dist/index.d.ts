import "@simplewebauthn/browser";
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
  isAnonymous?: boolean | null;
  /** Application-owned public attributes. Private metadata is never exposed. */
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
/** A pending sign-in still needs one or more steps before a session can be issued. */
type AllAuthSessionTaskName = "verify-sms" | "select-organization" | "enroll-mfa";
/** Read-only status returned by the project while its HTTP-only task cookie is active. */
type AllAuthSessionTask = {
  sessionTaskRedirect: true;
  task: "verify-sms";
  suffix: string;
} | {
  sessionTaskRedirect: true;
  task: "select-organization";
  organizations: {
    id: string;
    name: string;
  }[];
  hasMore: boolean;
} | {
  sessionTaskRedirect: true;
  task: "enroll-mfa";
  passwordRequired: boolean;
};
/** A single display of the authenticator secret and recovery codes. Keep in memory only. */
type AllAuthTaskEnrollment = {
  method: "totp";
  totpURI: string;
  backupCodes: string[];
};
/** Verified contacts are separate from the current primary sign-in address. */
type AllAuthProfileEmails = {
  primary: string;
  addresses: {
    id: string;
    email: string;
    verifiedAt: string;
  }[];
  canPromote: boolean;
};
/** Start a session-bound profile change. A promotion needs both mailbox codes. */
type AllAuthProfileEmailRequest = {
  action: "add";
  email: string;
} | {
  action: "promote" | "remove";
  id: string;
};
/** A remembered browser, distinct from the active session. */
type AllAuthTrustedDevice = {
  id: string;
  kind: "recognized" | "mfa";
  current: boolean;
  createdAt: string;
  lastSeenAt: string | null;
  expiresAt: string;
};
/** Page of device registrations and the account's supported reverification method. */
type AllAuthDeviceSecurity = {
  devices: AllAuthTrustedDevice[];
  hasMore: boolean;
  reverification: {
    fresh: boolean;
    seconds: number;
    method: "password" | "password-totp" | "sign-in";
  };
};
/** Read permissions that a task owner may approve once each. */
type AllAuthTaskScope = "allauth.profile.read" | "allauth.organizations.read" | "allauth.sessions.summary";
/** An agent request for review. Treat names and reasons as untrusted text. */
interface AllAuthAgentTask {
  task_id: string;
  agent_id: string;
  agent_name: string;
  host_name: string;
  reason: string;
  capabilities: AllAuthTaskScope[];
  executed: AllAuthTaskScope[];
  created_at: string;
  expires_at: string;
  status: "pending" | "approved" | "denied" | "revoked" | "expired" | "completed";
}
/** An account already signed in on this browser. Refresh handles after switching. */
interface AllAuthDeviceAccount {
  handle: string;
  current: boolean;
  email: string;
  name: string;
}
/** Redirects stay within the embedding app, including after an OAuth callback. */
export declare function appPath(value?: string): string;
/** Produces the absolute same-origin callback required by the auth service. */
export declare function appCallback(value: string, origin: string): string;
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
    perSeat?: boolean;
    trialDays?: number;
    entitlements?: string[];
  }[];
  entitlements?: string[];
  requiredSeats?: number;
  purchasedSeats?: number | null;
  trialEnd?: string;
  plan: string | null;
  periodEnd: string | null;
  checkedAt: string | null;
};
type TenantBillingScope = {
  organizationId?: string;
};
/** Configure a single same-origin application proxy. Credentials belong on the server. */
export interface AllAuthBrowserOptions {
  basePath?: string;
  onTwoFactorRedirect?: (methods?: string[]) => void;
  /** Pending sign-in requires a follow-up through sessionTasks.status(). */
  onSessionTaskRedirect?: (task?: AllAuthSessionTaskName) => void;
}
/** Use in the browser after hydration. No network traffic starts until the first request or subscription. */
export declare function createAllAuthClient(options?: AllAuthBrowserOptions): {
  billing: {
    state: (scope?: TenantBillingScope) => Promise<TenantBillingState>;
    refresh: (scope?: TenantBillingScope) => Promise<TenantBillingState>;
    checkout: (plan: string, scope?: TenantBillingScope) => Promise<{
      url: string | null;
    }>;
    portal: (scope?: TenantBillingScope) => Promise<{
      url: string;
    }>;
    check: (feature: string, scope?: TenantBillingScope) => Promise<{
      allowed: boolean;
    }>;
    trackSignup: (input: {
      clickId: string;
      consent: true;
    }) => Promise<{
      queued: boolean;
    }>;
  };
  /** Invoke from a click handler to let the browser open the provider window. */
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
  }) => Promise<ClientResult<AllAuthSession>>;
  sessionTasks: {
    status: (input?: ({
      offset?: number;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<AllAuthSessionTask>>;
    verifySms: (input: {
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
    }) => Promise<ClientResult<AllAuthSession | AllAuthSessionTask>>;
    selectOrganization: (input: {
      organizationId: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<AllAuthSession | AllAuthSessionTask>>;
    startMfa: (input?: ({
      password?: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<AllAuthTaskEnrollment>>;
    verifyMfa: (input: {
      code: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<AllAuthSession>>;
    cancel: (input?: (Record<never, never> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      cancelled: true;
    }>>;
  };
  profileEmails: {
    list: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<AllAuthProfileEmails>>;
    request: (input: AllAuthProfileEmailRequest & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      requestId: string;
    }>>;
    verify: (input: {
      requestId: string;
      code: string;
      primaryCode?: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<AllAuthProfileEmails>>;
  };
  sessionSecurity: {
    devices: (input?: ({
      offset?: number;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<AllAuthDeviceSecurity>>;
    forgetDevice: (input: (Pick<AllAuthTrustedDevice, "id" | "kind"> | {
      all: true;
    }) & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      forgotten: number;
    }>>;
    reverify: (input: {
      password: string;
      code?: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      verified: true;
      expiresAt: string;
    }>>;
  };
  issueTemplateToken: (input: {
    template: string;
  } & {
    fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    };
  }, options?: {
    headers?: HeadersInit | undefined;
    signal?: AbortSignal | undefined;
  }) => Promise<ClientResult<{
    jwt: string;
    expiresAt: string;
  }>>;
  agentTasks: {
    list: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      tasks: AllAuthAgentTask[];
      analytics: Record<"executions" | "pending" | "completed" | "denied" | "revoked" | "expired", number>;
    }>>;
    decide: (input: {
      task_id: string;
      capabilities: readonly AllAuthTaskScope[];
      action: "approve" | "deny";
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      status: "approved" | "denied";
    }>>;
    revoke: (input: {
      task_id: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      status: "revoked";
    }>>;
  };
  deviceAccounts: {
    list: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<AllAuthDeviceAccount[]>>;
    switch: (input: {
      handle: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      success: true;
    }>>;
    remove: (input: {
      handle: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      success: true;
    }>>;
  };
  registration: {
    request: (input: {
      email: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      received: true;
    }>>;
    accept: (input: {
      accepted: true;
      url: string;
      version: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      accepted: true;
    }>>;
  };
  subscribeSession(listener: (state: AllAuthSessionState) => void): () => void;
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
    }) => Promise<ClientResult<{
      sms: boolean;
      phoneSignUp?: true;
      smsSecondFactor?: true;
      suffix: string | null;
      challenge: boolean;
      siteKey: string | null;
    }>>;
    sendCode: (input: {
      phone: string;
      purpose: "sign-in" | "enroll" | "sign-up" | "second-factor";
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      id: string;
    }>>;
    confirmSignUp: (input: {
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
    }) => Promise<ClientResult<{
      verified: true;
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
      url?: string;
      redirect?: boolean;
    } & {
      sessionTaskRedirect?: boolean;
      task?: AllAuthSessionTaskName;
    } & {
      user?: AllAuthUser;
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
    }) => Promise<ClientResult<{
      url?: string;
      redirect?: boolean;
    } & {
      sessionTaskRedirect?: boolean;
      task?: AllAuthSessionTaskName;
    } & {
      user?: AllAuthUser;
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
    }) => Promise<ClientResult<{
      url?: string;
      redirect?: boolean;
    } & {
      sessionTaskRedirect?: boolean;
      task?: AllAuthSessionTaskName;
    } & {
      user?: AllAuthUser;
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
    }) => Promise<ClientResult<{
      url?: string;
      redirect?: boolean;
    } & {
      sessionTaskRedirect?: boolean;
      task?: AllAuthSessionTaskName;
    } & {
      user?: AllAuthUser;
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
    }) => Promise<ClientResult<{
      url?: string;
      redirect?: boolean;
    } & {
      sessionTaskRedirect?: boolean;
      task?: AllAuthSessionTaskName;
    } & {
      user?: AllAuthUser;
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
      url?: string;
      redirect?: boolean;
    } & {
      sessionTaskRedirect?: boolean;
      task?: AllAuthSessionTaskName;
    } & {
      user?: AllAuthUser;
      twoFactorRedirect?: boolean;
      twoFactorMethods?: string[];
    }>>;
    passkey: (options?: ({
      extensions?: import("@simplewebauthn/browser").PublicKeyCredentialCreationOptionsJSON["extensions"];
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
      error: AllAuthClientError;
    } & {
      webauthn?: {
        response: import("@simplewebauthn/browser").AuthenticationResponseJSON;
        clientExtensionResults: import("@simplewebauthn/browser").AuthenticationExtensionsClientOutputs;
      } | undefined;
    }) | ({
      data: ({
        url?: string;
        redirect?: boolean;
      } & {
        sessionTaskRedirect?: boolean;
        task?: AllAuthSessionTaskName;
      } & {
        user?: AllAuthUser;
        twoFactorRedirect?: boolean;
        twoFactorMethods?: string[];
      } & Partial<AllAuthSession>) | null;
      error: null;
    } & {
      webauthn?: {
        response: import("@simplewebauthn/browser").AuthenticationResponseJSON;
        clientExtensionResults: import("@simplewebauthn/browser").AuthenticationExtensionsClientOutputs;
      } | undefined;
    }) | {
      data: null;
      error: AllAuthClientError | null;
    }>;
  };
  signUp: {
    phone: (input: {
      id: string;
      email: string;
      name: string;
      otp: string;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      url?: string;
      redirect?: boolean;
    } & {
      sessionTaskRedirect?: boolean;
      task?: AllAuthSessionTaskName;
    } & {
      user?: AllAuthUser;
      twoFactorRedirect?: boolean;
      twoFactorMethods?: string[];
    } & Partial<AllAuthSession>>>;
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
    }) => Promise<ClientResult<{
      user: AllAuthUser;
    } & {
      sessionTaskRedirect?: boolean;
      task?: AllAuthSessionTaskName;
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
  }) => Promise<ClientResult<{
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
  }) => Promise<ClientResult<{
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
  }) => Promise<ClientResult<{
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
  }) => Promise<ClientResult<{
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
  }) => Promise<ClientResult<{
    user: AllAuthUser;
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
  }) => Promise<ClientResult<{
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
  }) => Promise<ClientResult<{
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
  }) => Promise<ClientResult<{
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
  }) => Promise<ClientResult<{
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
  }) => Promise<ClientResult<{
    url?: string;
    redirect?: boolean;
  } & {
    sessionTaskRedirect?: boolean;
    task?: AllAuthSessionTaskName;
  } & {
    user?: AllAuthUser;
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
  }) => Promise<ClientResult<{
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
  }) => Promise<ClientResult<{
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
  }) => Promise<ClientResult<{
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
  }) => Promise<ClientResult<{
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
  }) => Promise<ClientResult<{
    url?: string;
    redirect?: boolean;
  } & {
    sessionTaskRedirect?: boolean;
    task?: AllAuthSessionTaskName;
  } & {
    user: AllAuthUser | null;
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
      url?: string;
      redirect?: boolean;
    } & {
      sessionTaskRedirect?: boolean;
      task?: AllAuthSessionTaskName;
    } & {
      user?: AllAuthUser;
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
      success: boolean;
    }>>;
  };
  organization: {
    forTab(organizationId: string): Readonly<{
      organizationId: string;
      getMemberRole: () => Promise<ClientResult<{
        role: string;
      }>>;
      hasPermission: (permissions: AllAuthPermissions) => Promise<ClientResult<{
        success: boolean;
        error?: string | null;
      }>>;
      profile: () => Promise<ClientResult<{
        publicMetadata: Record<string, unknown>;
        roleSet: string | null;
        applicationRole: string | null;
      }>>;
      listMembers: ({ limit, offset }?: {
        limit?: number;
        offset?: number;
      }) => Promise<ClientResult<{
        members: (AllAuthOrganizationMember & {
          user: Pick<AllAuthUser, "id" | "name" | "email" | "image">;
        })[];
        total: number;
      }>>;
      listTeams: () => Promise<ClientResult<AllAuthTeam[]>>;
      listRoles: () => Promise<ClientResult<AllAuthOrganizationRole[]>>;
      listInvitations: () => Promise<ClientResult<AllAuthInvitation[]>>;
    }>;
    enrollment: {
      discover: () => Promise<ClientResult<{
        offers: ({
          organizationId: string;
        } & {
          name: string;
          mode: "invitation" | "suggestion";
          pending: boolean;
        })[];
      }>>;
      profile: (organizationId: string) => Promise<ClientResult<{
        publicMetadata: Record<string, unknown>;
        roleSet: string | null;
        applicationRole: string | null;
      }>>;
      accept: (organizationId: string) => Promise<ClientResult<{
        member: AllAuthOrganizationMember;
      }>>;
      request: (organizationId: string) => Promise<ClientResult<{
        pending: true;
      }>>;
      withdraw: (organizationId: string) => Promise<ClientResult<{
        success: true;
      }>>;
      queue: (organizationId: string, offset?: number) => Promise<ClientResult<{
        requests: {
          id: string;
          email: string;
          createdAt: string;
        }[];
        more: boolean;
      }>>;
      review: (organizationId: string, requestId: string, decision: "approve" | "reject") => Promise<ClientResult<{
        member: AllAuthOrganizationMember;
      } | {
        success: true;
      }>>;
    };
    accessKeys: {
      list: (organizationId: string) => Promise<ClientResult<{
        keys: ({
          organizationId: string;
        } & {
          id: string;
          name: string;
          audience: string;
          scopes: string[];
          expiresAt: string;
        })[];
      }>>;
      create: (input: {
        organizationId: string;
      } & {
        name: string;
        audience: string;
        scopes: string[];
        expiresInDays?: number;
      }) => Promise<ClientResult<{
        credential: {
          organizationId: string;
        } & {
          id: string;
          name: string;
          audience: string;
          scopes: string[];
          expiresAt: string;
        };
        key: string;
      }>>;
      rotate: (input: {
        organizationId: string;
      } & {
        id: string;
        expiresInDays?: number;
      }) => Promise<ClientResult<{
        credential: {
          organizationId: string;
        } & {
          id: string;
          name: string;
          audience: string;
          scopes: string[];
          expiresAt: string;
        };
        key: string;
      }>>;
      revoke: (organizationId: string, id: string) => Promise<ClientResult<{
        revoked: true;
      }>>;
    };
    list: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<AllAuthOrganization[]>>;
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
    }) => Promise<ClientResult<AllAuthOrganization & {
      members: AllAuthOrganizationMember[];
      invitations: AllAuthInvitation[];
      teams: AllAuthTeam[];
    }>>;
    getActiveMember: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<AllAuthOrganizationMember>>;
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<AllAuthInvitation & {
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
    }) => Promise<ClientResult<AllAuthInvitation[]>>;
    listUserInvitations: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<(AllAuthInvitation & {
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
    }) => Promise<ClientResult<{
      members: (AllAuthOrganizationMember & {
        user: Pick<AllAuthUser, "id" | "name" | "email" | "image">;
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
    }) => Promise<ClientResult<AllAuthOrganizationRole[]>>;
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
    }) => Promise<ClientResult<AllAuthOrganizationRole>>;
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
    }) => Promise<ClientResult<AllAuthTeam[]>>;
    listUserTeams: (options?: (ClientQueryOptions<Readonly<Record<string, string | number | boolean | undefined>>> & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }) | undefined, fetchOptions?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<AllAuthTeam[]>>;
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
    }) => Promise<ClientResult<AllAuthTeamMember[]>>;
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
    }) => Promise<ClientResult<{
      status: boolean;
    }>>;
    hasPermission: (input: {
      organizationId?: string;
    } & {
      permissions: AllAuthPermissions;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
      member: AllAuthOrganizationMember;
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
    }) => Promise<ClientResult<AllAuthOrganization & {
      members: AllAuthOrganizationMember[];
    }>>;
    update: (input: {
      organizationId?: string;
    } & {
      data: Partial<Pick<AllAuthOrganization, "name" | "slug" | "logo" | "metadata">>;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<AllAuthOrganization>>;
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
    }) => Promise<ClientResult<AllAuthOrganization>>;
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
    }) => Promise<ClientResult<AllAuthOrganization>>;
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
    }) => Promise<ClientResult<AllAuthInvitation>>;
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
    }) => Promise<ClientResult<{
      invitation: AllAuthInvitation;
      member: AllAuthOrganizationMember;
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
    }) => Promise<ClientResult<{
      invitation: AllAuthInvitation;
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
    }) => Promise<ClientResult<AllAuthInvitation>>;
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
    }) => Promise<ClientResult<AllAuthOrganizationMember>>;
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
    }) => Promise<ClientResult<{
      member: AllAuthOrganizationMember;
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
    }) => Promise<ClientResult<AllAuthOrganizationMember>>;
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
    }) => Promise<ClientResult<AllAuthTeam>>;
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
    }) => Promise<ClientResult<AllAuthTeam>>;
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<AllAuthTeam>>;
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
    }) => Promise<ClientResult<AllAuthTeamMember>>;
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
    }) => Promise<ClientResult<{
      message: string;
    }>>;
    createRole: (input: {
      organizationId?: string;
    } & {
      role: string;
      permission: AllAuthPermissions;
    } & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      success: boolean;
      roleData: AllAuthOrganizationRole;
      statements: AllAuthPermissions;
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
        permission?: AllAuthPermissions;
      };
    })) & {
      fetchOptions?: {
        headers?: HeadersInit | undefined;
        signal?: AbortSignal | undefined;
      };
    }, options?: {
      headers?: HeadersInit | undefined;
      signal?: AbortSignal | undefined;
    }) => Promise<ClientResult<{
      success: boolean;
      roleData: AllAuthOrganizationRole;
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
      url?: string;
      redirect?: boolean;
    } & {
      sessionTaskRedirect?: boolean;
      task?: AllAuthSessionTaskName;
    } & {
      user?: AllAuthUser;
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
    }) => Promise<ClientResult<{
      url?: string;
      redirect?: boolean;
    } & {
      sessionTaskRedirect?: boolean;
      task?: AllAuthSessionTaskName;
    } & {
      user?: AllAuthUser;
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
      totpURI: string;
    }>>;
  };
  passkey: {
    addPasskey: (options?: ({
      extensions?: import("@simplewebauthn/browser").PublicKeyCredentialCreationOptionsJSON["extensions"];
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
        sessionTaskRedirect?: boolean;
        task?: AllAuthSessionTaskName;
      } & {
        user?: AllAuthUser;
        twoFactorRedirect?: boolean;
        twoFactorMethods?: string[];
      } & Partial<AllAuthSession>>) | null;
      error: null;
    } | {
      data: null;
      error: AllAuthClientError | null;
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<{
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
    }) => Promise<ClientResult<AllAuthPasskey[]>>;
  };
};
/** The framework-independent client returned by createAllAuthClient. */
export type AllAuthClient = ReturnType<typeof createAllAuthClient>;
export type { AllAuthAgentTask, AllAuthClientError, AllAuthDeviceAccount, AllAuthDeviceSecurity, AllAuthInvitation, AllAuthOrganization, AllAuthOrganizationMember, AllAuthOrganizationRole, AllAuthPasskey, AllAuthPermissions, AllAuthProfileEmailRequest, AllAuthProfileEmails, AllAuthSession, AllAuthSessionState, AllAuthSessionTask, AllAuthSessionTaskName, AllAuthTaskEnrollment, AllAuthTaskScope, AllAuthTeam, AllAuthTeamMember, AllAuthTrustedDevice, AllAuthUser, ClientResult, TenantBillingScope, TenantBillingState };