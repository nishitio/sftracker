// Server-only authentication helpers built on top of next-auth

export async function getServerAuthSession(...args: any[]): Promise<any | null> {
  try {
    const { getServerSession } = await import('next-auth');
    const { getAuthOptions } = await import('./options');
    const options = await getAuthOptions();
    // getServerSession can accept (req, res, options) in Pages Router or (options) in App Router
    if (args.length >= 2) {
      // Pages Router style: (req, res)
      // @ts-ignore
      return await getServerSession(args[0], args[1], options);
    }
    // App Router style: only options
    // @ts-ignore
    return await getServerSession(options);
  } catch {
    return null;
  }
}

export async function getCurrentUser(...args: any[]): Promise<any | null> {
  const session = await getServerAuthSession(...args);
  return session?.user ?? null;
}

export function requireRoleServer(allowed: string | string[]) {
  const allowedArr = Array.isArray(allowed) ? allowed : [allowed];
  return (user: any | null) => {
    const role = (user as any)?.role ?? 'guest';
    return allowedArr.includes(role) || (role === 'admin' && allowedArr.includes('influencer'));
  };
}
