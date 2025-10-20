// Lightweight RBAC utilities that do not depend on Next.js or next-auth at runtime.
// These helpers can be used in both server and client environments.

export type Role = 'admin' | 'influencer' | 'user' | 'guest';

export const Roles = {
  Admin: 'admin' as Role,
  Influencer: 'influencer' as Role,
  User: 'user' as Role,
  Guest: 'guest' as Role,
};

// Role hierarchy allows higher roles to access lower-role routes when appropriate.
// e.g., admin inherits influencer and user permissions.
export const ROLE_HIERARCHY: Record<Role, ReadonlyArray<Role>> = {
  admin: ['admin', 'influencer', 'user', 'guest'],
  influencer: ['influencer', 'user', 'guest'],
  user: ['user', 'guest'],
  guest: ['guest'],
};

export type RoutePolicy = {
  // Route pattern supports:
  // - exact paths: "/login"
  // - prefix paths: "/admin" (treated as prefix unless exact is true)
  // - path w/ splat: "/admin/:path*" or "/api/admin/:path*"
  // - RegExp via patternRegex
  pattern?: string;
  patternRegex?: RegExp;
  // Allowed roles for the route (after applying hierarchy)
  allow: Role[];
  // If true, pattern must match exactly (no prefix)
  exact?: boolean;
  // If true, this route is public and does not require auth
  isPublic?: boolean;
};

const makeRegexFromPattern = (pattern: string, exact?: boolean): RegExp => {
  // Convert Next.js style pattern with ":path*" into a regex
  const escaped = pattern
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/:path\*/g, '.*');
  const source = exact ? `^${escaped}$` : `^${escaped}(?:/.*)?$`;
  return new RegExp(source);
};

const routePolicies: RoutePolicy[] = [
  // Public routes
  { pattern: '/', allow: ['guest', 'user', 'influencer', 'admin'], exact: true, isPublic: true },
  { pattern: '/login', allow: ['guest', 'user', 'influencer', 'admin'], exact: true, isPublic: true },
  { pattern: '/auth', allow: ['guest', 'user', 'influencer', 'admin'], isPublic: true },
  { pattern: '/api/auth', allow: ['guest', 'user', 'influencer', 'admin'], isPublic: true },

  // Admin-only areas (admin inherits everything)
  { pattern: '/admin', allow: ['admin'] },
  { pattern: '/api/admin/:path*', allow: ['admin'] },

  // Influencer areas (admin also allowed via hierarchy)
  { pattern: '/influencer', allow: ['influencer'] },
  { pattern: '/dashboard', allow: ['influencer', 'user', 'admin'] },
  { pattern: '/api/influencer/:path*', allow: ['influencer'] },
];

// Evaluate whether the given pathname matches the policy's pattern
const policyMatches = (pathname: string, policy: RoutePolicy): boolean => {
  if (policy.patternRegex) return policy.patternRegex.test(pathname);
  if (!policy.pattern) return false;
  const regex = makeRegexFromPattern(policy.pattern, policy.exact);
  return regex.test(pathname);
};

export type AccessDecision = {
  allowed: boolean;
  requiredRoles: Role[];
  matchedPolicy?: RoutePolicy;
  reason?: string;
};

export const getAccessDecision = (opts: { role: Role; pathname: string }): AccessDecision => {
  const { role, pathname } = opts;

  // Find the most specific policy that matches (longest pattern wins)
  const matchingPolicies = routePolicies.filter((p) => policyMatches(pathname, p));
  const matched = matchingPolicies.sort((a, b) => {
    const aLen = a.pattern?.length ?? 0;
    const bLen = b.pattern?.length ?? 0;
    return bLen - aLen;
  })[0];

  if (!matched) {
    // If no policy matches, default to public access (opt-in RBAC)
    return { allowed: true, requiredRoles: [], reason: 'no_policy_match' };
  }

  if (matched.isPublic) {
    return { allowed: true, requiredRoles: matched.allow, matchedPolicy: matched, reason: 'public' };
  }

  // Expand role with hierarchy
  const roleSet = new Set(ROLE_HIERARCHY[role] ?? [role]);
  const allowed = matched.allow.some((r) => roleSet.has(r));

  return {
    allowed,
    requiredRoles: matched.allow,
    matchedPolicy: matched,
    reason: allowed ? 'role_allowed' : 'role_forbidden',
  };
};

export const isAuthorized = (role: Role, pathname: string): boolean => {
  return getAccessDecision({ role, pathname }).allowed;
};

export const requireRole = (roles: Role | Role[]) => {
  const allowed = Array.isArray(roles) ? roles : [roles];
  return (role: Role): boolean => {
    const roleSet = new Set(ROLE_HIERARCHY[role] ?? [role]);
    return allowed.some((r) => roleSet.has(r));
  };
};

// Convenience helpers for typical checks
export const isAdminRoute = (pathname: string) => policyMatches(pathname, { pattern: '/admin' });
export const isInfluencerRoute = (pathname: string) =>
  policyMatches(pathname, { pattern: '/influencer' }) || policyMatches(pathname, { pattern: '/api/influencer/:path*' });

export const PUBLIC_PATHS = ['/login', '/', '/auth', '/api/auth'];

export const matchAny = (pathname: string, patterns: string[]) =>
  patterns.some((p) => policyMatches(pathname, { pattern: p }));
