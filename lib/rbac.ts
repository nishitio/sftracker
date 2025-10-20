export type Role = 'admin' | 'influencer'

export const ADMIN_PREFIX = '/admin'
export const INFLUENCER_PREFIX = '/influencer'

export function getRoleFromCookie(cookieString?: string): Role | null {
  try {
    const source = cookieString ?? (typeof document !== 'undefined' ? document.cookie : '')
    const match = source.split(';').map((s) => s.trim()).find((s) => s.startsWith('role='))
    if (!match) return null
    const value = decodeURIComponent(match.split('=')[1] || '')
    if (value === 'admin' || value === 'influencer') return value
    return null
  } catch {
    return null
  }
}

export function requiredRoleForPath(pathname: string): Role | null {
  if (pathname.startsWith(ADMIN_PREFIX)) return 'admin'
  if (pathname.startsWith(INFLUENCER_PREFIX)) return 'influencer'
  return null
}

export function isAllowedPathForRole(pathname: string, role: Role | null): boolean {
  const required = requiredRoleForPath(pathname)
  if (!required) return true
  return role === required
}
