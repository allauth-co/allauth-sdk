//#region sdk/support-server.d.ts
/** Explicit server opt-in for connected-application support sessions. */
interface AllAuthSupportAccessOptions {
  enabled: true;
  /** Must match the catch-all route mounting createAllAuthProxy. */
  basePath?: string;
  /** Fixed application path visited after a successful handoff. */
  afterStartUrl?: string;
  /** Exact main-app administrator destination for isolated application support. */
  applicationReturnUrl?: string;
}
//#endregion
//#region sdk/broker-two-factor-server.d.ts
/** Enable only when the app renders the matching SDK SignIn challenge. */
interface AllAuthBrokerTwoFactorOptions {
  signInUrl: string;
}
//#endregion
//#region sdk/next.d.ts
interface AllAuthProxyOptions$1 {
  project: string;
  proxySecret: string;
  appOrigin: string;
  allauthURL?: string;
  /** Opt into the matching SDK SignIn challenge; older integrations retain hosted MFA. */
  brokerTwoFactor?: AllAuthBrokerTwoFactorOptions;
  /** Enable the explicitly registered support callback and safe session restoration. */
  supportAccess?: AllAuthSupportAccessOptions;
  /** Extract the IP using headers verified by your hosting provider. */
  getClientIP?: (request: Request) => string | undefined;
}
//#endregion
//#region sdk-server/index.d.ts
/** Shared application proxy options plus the local route mounted by your server. */
interface AllAuthProxyOptions extends AllAuthProxyOptions$1 {
  /** Same-origin route prefix. Defaults to /api/allauth. */
  basePath?: string;
}
/** Mount this Fetch handler on the application's auth route. No framework routing context is required. */
declare function createAllAuthProxy({
  basePath,
  ...options
}: AllAuthProxyOptions): (request: Request) => Promise<Response>;
/** Configure one project environment. Omit credentials the server does not need. */
interface AllAuthServerOptions {
  project: string;
  /** Exact service origin, defaulting to the hosted AllAuth service. */
  allauthURL?: string;
  /** The registered application origin and proxy secret enable session and permission checks. */
  appOrigin?: string;
  proxySecret?: string;
  /** A directory:read credential for this project. */
  directoryKey?: string;
  /** A separate organizations:manage credential for this project. */
  organizationsKey?: string;
  /** Optional trusted Fetch implementation, e.g. a worker service binding. */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
}
/** Structured failure. The code and optional Retry-After never contain the service response body. */
interface AllAuthServerError extends Error {
  name: "AllAuthServerError";
  status: number;
  code: string;
  retryAfter?: string;
}
/** Narrow SDK failures without parsing error messages. */
declare function isAllAuthServerError(value: unknown): value is AllAuthServerError;
/** A live project identity. This projection excludes session tokens and private metadata. */
interface AllAuthServerSession {
  session: {
    id: string;
    userId: string;
    expiresAt: string;
    createdAt: string;
    activeOrganizationId: string | null;
    activeTeamId: string | null;
    impersonatedBy: string | null;
  };
  user: {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    isAnonymous: boolean;
    twoFactorEnabled: boolean;
    publicMetadata: unknown;
  };
}
/** Optional outgoing response headers allow refresh and clear-cookie handling. */
interface SessionOptions {
  responseHeaders?: Headers;
}
/** Guards exclude anonymous and impersonated identities unless explicitly admitted. */
interface SessionGuardOptions extends SessionOptions {
  allowAnonymous?: boolean;
  allowImpersonation?: boolean;
  requireVerifiedEmail?: boolean;
}
/** Explicit organization context prevents implicit fallback to another tab's selection. */
interface OrganizationPermission {
  organizationId: string;
  permissions: Record<string, readonly string[]>;
}
/** Directory request page. Each page represents one live read. */
interface PageOptions {
  limit?: number;
  offset?: number;
}
interface Pagination {
  total: number;
  limit: number;
  offset: number;
}
/** Project and page identity returned with every directory result. */
interface DirectoryPage extends Pagination {
  project: string;
  projectId: string;
  environment: "development" | "production";
}
/** Safe directory user fields, including live restriction flags. */
interface DirectoryUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  twoFactorEnabled: boolean | null;
  image: string | null;
  banned: boolean | null;
  banExpires: string | null;
  directoryDisabled: boolean | null;
  createdAt: string;
  updatedAt: string;
}
/** Safe directory organization. */
interface DirectoryOrganization {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  createdAt: string;
}
/** A membership relates a user ID and an organization ID by a separate member ID. */
interface OrganizationMember {
  id: string;
  userId: string;
  organizationId: string;
  role: string;
  createdAt: string;
}
/** Built-in or custom role definition. Use hasPermission for live authorization. */
interface DirectoryRole {
  id: string;
  role: string;
  permission: Record<string, string[]>;
  builtIn: boolean;
}
/** Scope a member list to a user, an organization, or both. */
type MemberQuery = PageOptions & ({
  organizationId: string;
  userId?: string;
} | {
  organizationId?: string;
  userId: string;
});
/** A project-bound, application-managed organization. */
interface ManagedOrganization {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  externalId: string;
  joinPolicy: "restricted" | "open";
}
/** Pending, accepted or revoked invitation record. */
interface ManagedInvitation {
  id: string;
  organizationId: string;
  email: string;
  role: string | null;
  status: string;
  expiresAt: string;
}
/** Resolve this actor from a trusted server session, never a form submission. */
interface ManagedActor {
  organizationId: string;
  actorId: string;
}
/** Only pass this separately after authorizing the actor as an application operator. */
interface OperatorOverride {
  operator: true;
}
type ManagedMember = ManagedActor & {
  memberId: string;
};
type ManagedRole = "member" | "admin";
/** Create a project-scoped server client. No caller-supplied URL, token or HTTP headers select authority. */
declare function createAllAuthServer(options: AllAuthServerOptions): {
  getSession: (request: Request, {
    responseHeaders
  }?: SessionOptions) => Promise<AllAuthServerSession | null>;
  requireSession: (request: Request, guard?: SessionGuardOptions) => Promise<AllAuthServerSession>;
  hasPermission: (request: Request, {
    organizationId,
    permissions
  }: OrganizationPermission) => Promise<boolean>;
  requirePermission: (request: Request, input: OrganizationPermission) => Promise<void>;
  directory: {
    /** Read public user identity and restriction flags. */users: (input?: PageOptions & {
      userId?: string;
    }) => Promise<DirectoryPage & Record<"users", DirectoryUser[]>>; /** List organizations or look up one exact organization ID. */
    organizations: (input?: PageOptions & {
      organizationId?: string;
    }) => Promise<DirectoryPage & Record<"organizations", DirectoryOrganization[]>>; /** List memberships by user or organization, with optional intersection. */
    members(input: MemberQuery): Promise<DirectoryPage & Record<"members", OrganizationMember[]>>; /** Read built-in and custom role definitions. */
    roles: (input: PageOptions & {
      organizationId: string;
    }) => Promise<DirectoryPage & Record<"roles", DirectoryRole[]>>;
  };
  managedOrganizations: {
    /** Create or retrieve the organization bound to the external ID and initial owner. */create(input: Omit<ManagedOrganization, "id" | "logo"> & {
      ownerId: string;
      logo?: string | null;
    }): Promise<ManagedOrganization>; /** Load a managed organization by its AllAuth ID. */
    get: (organizationId: string) => Promise<ManagedOrganization>; /** Change display settings or joining policy. The external ID and slug are immutable. */
    update(input: {
      organizationId: string;
      name?: string;
      logo?: string | null;
      joinPolicy?: ManagedOrganization["joinPolicy"];
    }): Promise<ManagedOrganization>; /** Read the invitation roster on behalf of a live, authorized actor. */
    listInvitations(input: ManagedActor & PageOptions, override?: OperatorOverride): Promise<{
      total: number;
      invitations: ManagedInvitation[];
      limit: number;
      offset: number;
    }>; /** Issue or explicitly resend an invitation to an organization. */
    invite(input: ManagedActor & {
      email: string;
      role: ManagedRole;
      resend?: boolean;
    }, override?: OperatorOverride): Promise<ManagedInvitation>; /** Revoke a pending invitation. */
    revokeInvite(input: ManagedActor & {
      invitationId: string;
    }, override?: OperatorOverride): Promise<ManagedInvitation>; /** Change one ordinary member's role. */
    setMemberRole(input: ManagedMember & {
      role: ManagedRole;
    }, override?: OperatorOverride): Promise<OrganizationMember>; /** Remove one ordinary member. */
    removeMember(input: ManagedMember, override?: OperatorOverride): Promise<OrganizationMember>; /** Atomically transfer ownership. A repeated transfer may omit formerOwner. */
    transferOwner: (input: ManagedMember, override?: OperatorOverride) => Promise<{
      member: OrganizationMember;
      formerOwner?: OrganizationMember;
    }>;
  };
};
/** Server client bound to one project. */
type AllAuthServer = ReturnType<typeof createAllAuthServer>;
/** Authenticated webhook delivery. Deduplicate by deliveryId before applying external effects. */
interface VerifiedWebhook {
  deliveryId: string;
  id: string;
  type: string;
  timestamp: string;
  data: {
    event: {
      id: string;
      type: string;
      createdAt: string;
      outcome: "success" | "failure" | "blocked";
      metadata: Record<string, unknown>;
      userId?: string;
      actorId?: string;
      organizationId?: string;
      targetId?: string;
      clientId?: string;
    };
    user?: {
      id: string;
      name: string;
      email: string;
      emailVerified: boolean;
      image?: string;
      publicMetadata?: Record<string, unknown>;
    };
  };
}
/** Verify the exact request bytes and a five-minute signing window before parsing an AllAuth webhook. */
declare function verifyWebhook(request: Request, secret: string): Promise<VerifiedWebhook>;
//#endregion
export { type AllAuthBrokerTwoFactorOptions, AllAuthProxyOptions, AllAuthServer, AllAuthServerError, AllAuthServerOptions, AllAuthServerSession, type AllAuthSupportAccessOptions, DirectoryOrganization, DirectoryPage, DirectoryRole, DirectoryUser, ManagedActor, ManagedInvitation, ManagedOrganization, MemberQuery, OperatorOverride, OrganizationMember, OrganizationPermission, PageOptions, SessionGuardOptions, SessionOptions, VerifiedWebhook, createAllAuthProxy, createAllAuthServer, isAllAuthServerError, verifyWebhook };