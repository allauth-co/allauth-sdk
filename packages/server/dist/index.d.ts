/** Enable only when the app renders the matching SDK SignIn challenge. */
interface AllAuthBrokerTwoFactorOptions {
  signInUrl: string;
}
/** Opt two or more HTTPS applications in one project into explicit browser handoff. */
interface AllAuthSatelliteOptions {
  /** Exact registered project primary origin. */
  primaryOrigin: string;
  /** Explicitly trusted registered apps allowed to receive the same session. */
  satelliteOrigins: readonly string[];
  /** Fixed local destination on this satellite, defaulting to /. */
  returnPath?: string;
}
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
interface AllAuthProxyOptions$1 {
  project: string;
  proxySecret: string;
  appOrigin: string;
  allauthURL?: string;
  /** Opt into the matching SDK SignIn challenge; older integrations retain hosted MFA. */
  brokerTwoFactor?: AllAuthBrokerTwoFactorOptions;
  /** Enable the explicitly registered support callback and safe session restoration. */
  supportAccess?: AllAuthSupportAccessOptions;
  /** Explicit session handoff between trusted HTTPS origins registered to this project. */
  satellite?: AllAuthSatelliteOptions;
  /** Extract the IP using headers verified by your hosting provider. */
  getClientIP?: (request: Request) => string | undefined;
}
/** Trusted server settings for an OAuth-protected MCP endpoint. */
interface AllAuthMcpResourceOptions {
  /** Exact issuer from discovery, either a platform origin or project issuer URL. */
  issuer: string;
  /** Exact public HTTPS tool endpoint, including the path. */
  resource: string;
  /** Dedicated confidential OAuth client linked to this resource. */
  clientId: string;
  clientSecret: string;
  /** Explicit client registrations allowed to bring user grants to the server. */
  allowedClients: readonly string[];
  /** Supported scopes. Each protected operation chooses a nonempty subset. */
  scopes: readonly string[];
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
}
/** Advertise OAuth protected resource metadata and check each user grant with AllAuth. */
export declare function createAllAuthMcpResource(options: AllAuthMcpResourceOptions): {
  metadataUrl: string;
  /** Serve publicly on GET at metadataUrl. */
  metadata: () => Response;
  /** Stop on a response. Only the success branch carries the verified subject. */
  authorize(request: Request, required: readonly string[]): Promise<{
    ok: false;
    response: Response;
  } | {
    ok: true;
    subject: string;
    clientId: string;
    scopes: any[];
  }>;
};
/** Shared application proxy options plus the local route mounted by your server. */
export interface AllAuthProxyOptions extends AllAuthProxyOptions$1 {
  /** Same-origin route prefix. Defaults to /api/allauth. */
  basePath?: string;
}
/** Mount this Fetch handler on the application's auth route. No framework routing context is required. */
export declare function createAllAuthProxy({ basePath, ...options }: AllAuthProxyOptions): (request: Request) => Promise<Response>;
/** Configure one project environment. Omit credentials the server does not need. */
export interface AllAuthServerOptions {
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
  /** Credential of a single machine in this environment. Never expose it in a browser. */
  machineKey?: string;
  /** Separate tenant billing usage key. This can act on all billing subjects in the project. */
  billingKey?: string;
  /** Optional trusted Fetch implementation, e.g. a worker service binding. */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
}
/** Structured failure. The code and optional Retry-After never contain the service response body. */
export interface AllAuthServerError extends Error {
  name: "AllAuthServerError";
  status: number;
  code: string;
  retryAfter?: string;
}
/** Narrow SDK failures without parsing error messages. */
export declare function isAllAuthServerError(value: unknown): value is AllAuthServerError;
/** A live project identity. This projection excludes session tokens and private metadata. */
export interface AllAuthServerSession {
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
export interface SessionOptions {
  responseHeaders?: Headers;
}
/** Guards exclude anonymous and impersonated identities unless explicitly admitted. */
export interface SessionGuardOptions extends SessionOptions {
  allowAnonymous?: boolean;
  allowImpersonation?: boolean;
  requireVerifiedEmail?: boolean;
}
/** Explicit organization context prevents implicit fallback to another tab's selection. */
export interface OrganizationPermission {
  organizationId: string;
  permissions: Record<string, readonly string[]>;
}
/** Directory request page. Each page represents one live read. */
export interface PageOptions {
  limit?: number;
  offset?: number;
}
interface Pagination {
  total: number;
  limit: number;
  offset: number;
}
/** Project and page identity returned with every directory result. */
export interface DirectoryPage extends Pagination {
  project: string;
  projectId: string;
  environment: "development" | "production";
}
/** Safe directory user fields, including live restriction flags. */
export interface DirectoryUser {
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
export interface DirectoryOrganization {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  createdAt: string;
}
/** A membership relates a user ID and an organization ID by a separate member ID. */
export interface OrganizationMember {
  id: string;
  userId: string;
  organizationId: string;
  role: string;
  createdAt: string;
}
/** Built-in or custom role definition. Use hasPermission for live authorization. */
export interface DirectoryRole {
  id: string;
  role: string;
  permission: Record<string, string[]>;
  builtIn: boolean;
}
/** Scope a member list to a user, an organization, or both. */
export type MemberQuery = PageOptions & ({
  organizationId: string;
  userId?: string;
} | {
  organizationId?: string;
  userId: string;
});
/** A project-bound, application-managed organization. */
export interface ManagedOrganization {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  externalId: string;
  joinPolicy: "restricted" | "open";
}
/** Pending, accepted or revoked invitation record. */
export interface ManagedInvitation {
  id: string;
  organizationId: string;
  email: string;
  role: string | null;
  status: string;
  expiresAt: string;
}
/** Resolve this actor from a trusted server session, never a form submission. */
export interface ManagedActor {
  organizationId: string;
  actorId: string;
}
/** Only pass this separately after authorizing the actor as an application operator. */
export interface OperatorOverride {
  operator: true;
}
type ManagedMember = ManagedActor & {
  memberId: string;
};
type ManagedRole = "member" | "admin";
/** Explicit authorization requirements from the receiving service. */
export interface MachineAccess {
  audience: string;
  scopes: readonly string[];
}
/** Identify exactly one authenticated customer in this application. */
export type BillingSubject = {
  userId: string;
  organizationId?: never;
} | {
  organizationId: string;
  userId?: never;
};
/** Every specified requirement must pass. */
export type BillingRequirements = {
  plan?: string;
  entitlement?: string;
  minimumSeats?: number;
} & ({
  plan: string;
} | {
  entitlement: string;
} | {
  minimumSeats: number;
});
/** A provider operation identified by a stable application event ID. */
export interface BillingEvent {
  feature: string;
  value: number;
  idempotencyKey: string;
}
/** Create a project-scoped server client. No caller-supplied URL, token or HTTP headers select authority. */
export declare function createAllAuthServer(options: AllAuthServerOptions): {
  getSession: (request: Request, { responseHeaders }?: SessionOptions) => Promise<AllAuthServerSession | null>;
  billing: {
    /** Check an entitlement, plan or seat threshold on a current subscription. */
    guard(subject: BillingSubject, { plan, entitlement, minimumSeats }: BillingRequirements): Promise<boolean>;
    /** Ask the configured billing service for feature access. */
    check(subject: BillingSubject, feature: string): Promise<boolean>;
    /** Record positive usage with an idempotency key. May incur customer charges. */
    usage: (subject: BillingSubject, event: BillingEvent) => Promise<{
      queued: boolean;
    }>;
    /** Set absolute headcount on a supported provider. May incur customer charges. */
    seats: (subject: BillingSubject, event: BillingEvent) => Promise<{
      queued: boolean;
    }>;
  };
  machines: {
    /** Issue a short-lived token for an administrator-approved audience and scope set. */
    issue({ audience, scopes, expiresInSeconds }: MachineAccess & {
      expiresInSeconds?: number;
    }): Promise<{
      token: string;
      machineId: string;
      id: string;
      audience: string;
      scopes: string[];
      expiresAt: string;
    }>;
    /** Introspect a machine token with the intended recipient's own machine key. */
    verify({ token, audience, scopes }: MachineAccess & {
      token: string;
    }): Promise<{
      machineId: string;
      id: string;
      audience: string;
      scopes: string[];
      expiresAt: string;
      kind: "machine";
    }>;
    /** Introspect an organization-owned key against a trusted tenant and receiving machine. */
    verifyOrganizationKey({ key: credential, organizationId, audience, scopes }: MachineAccess & {
      key: string;
      organizationId: string;
    }): Promise<{
      organizationId: string;
      id: string;
      audience: string;
      scopes: string[];
      expiresAt: string;
      kind: "organization";
    }>;
    /** Revoke one token as its issuer or its audience. */
    revoke({ id }: {
      id: string;
    }): Promise<{
      revoked: true;
    }>;
  };
  requireSession: (request: Request, guard?: SessionGuardOptions) => Promise<AllAuthServerSession>;
  hasPermission: (request: Request, { organizationId, permissions }: OrganizationPermission) => Promise<boolean>;
  requirePermission: (request: Request, input: OrganizationPermission) => Promise<void>;
  directory: {
    /** Read public user identity and restriction flags. */
    users: (input?: PageOptions & {
      userId?: string;
    }) => Promise<DirectoryPage & Record<"users", DirectoryUser[]>>;
    /** List organizations or look up one exact organization ID. */
    organizations: (input?: PageOptions & {
      organizationId?: string;
    }) => Promise<DirectoryPage & Record<"organizations", DirectoryOrganization[]>>;
    /** List memberships by user or organization, with optional intersection. */
    members(input: MemberQuery): Promise<DirectoryPage & Record<"members", OrganizationMember[]>>;
    /** Read built-in and custom role definitions. */
    roles: (input: PageOptions & {
      organizationId: string;
    }) => Promise<DirectoryPage & Record<"roles", DirectoryRole[]>>;
  };
  managedOrganizations: {
    /** Create or retrieve the organization bound to the external ID and initial owner. */
    create(input: Omit<ManagedOrganization, "id" | "logo"> & {
      ownerId: string;
      logo?: string | null;
    }): Promise<ManagedOrganization>;
    /** Load a managed organization by its AllAuth ID. */
    get: (organizationId: string) => Promise<ManagedOrganization>;
    /** Change display settings or joining policy. The external ID and slug are immutable. */
    update(input: {
      organizationId: string;
      name?: string;
      logo?: string | null;
      joinPolicy?: ManagedOrganization["joinPolicy"];
    }): Promise<ManagedOrganization>;
    /** Read the invitation roster on behalf of a live, authorized actor. */
    listInvitations(input: ManagedActor & PageOptions, override?: OperatorOverride): Promise<{
      total: number;
      invitations: ManagedInvitation[];
      limit: number;
      offset: number;
    }>;
    /** Issue or explicitly resend an invitation to an organization. */
    invite(input: ManagedActor & {
      email: string;
      role: ManagedRole;
      resend?: boolean;
    }, override?: OperatorOverride): Promise<ManagedInvitation>;
    /** Revoke a pending invitation. */
    revokeInvite(input: ManagedActor & {
      invitationId: string;
    }, override?: OperatorOverride): Promise<ManagedInvitation>;
    /** Change one ordinary member's role. */
    setMemberRole(input: ManagedMember & {
      role: ManagedRole;
    }, override?: OperatorOverride): Promise<OrganizationMember>;
    /** Remove one ordinary member. */
    removeMember(input: ManagedMember, override?: OperatorOverride): Promise<OrganizationMember>;
    /** Atomically transfer ownership. A repeated transfer may omit formerOwner. */
    transferOwner: (input: ManagedMember, override?: OperatorOverride) => Promise<{
      member: OrganizationMember;
      formerOwner?: OrganizationMember;
    }>;
  };
};
/** Server client bound to one project. */
export type AllAuthServer = ReturnType<typeof createAllAuthServer>;
/** Authenticated webhook delivery. Deduplicate by deliveryId before applying external effects. */
export interface VerifiedWebhook {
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
export declare function verifyWebhook(request: Request, secret: string): Promise<VerifiedWebhook>;
export type { AllAuthBrokerTwoFactorOptions, AllAuthMcpResourceOptions, AllAuthSatelliteOptions, AllAuthSupportAccessOptions };