import { getPrisma } from '../db';

// Helper: safely import a module, returning undefined on failure
async function safeImport<T = any>(path: string): Promise<T | undefined> {
  try {
    // @ts-ignore
    const mod = await import(path);
    return (mod as any).default ?? (mod as any);
  } catch {
    return undefined;
  }
}

async function hashCompare(plain: string, hash: string): Promise<boolean> {
  const bcrypt = await safeImport<any>('bcryptjs');
  if (!bcrypt) return false;
  return bcrypt.compare(plain, hash);
}

async function refreshGoogleAccessToken(token: any): Promise<any> {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID as string;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET as string;
    const refreshToken = token.refreshToken as string;
    const url = 'https://oauth2.googleapis.com/token';

    const params = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    const refreshed = await res.json();
    if (!res.ok) throw refreshed;

    return {
      ...token,
      accessToken: refreshed.access_token,
      accessTokenExpires: Date.now() + (refreshed.expires_in ?? 3600) * 1000,
      refreshToken: refreshed.refresh_token ?? token.refreshToken, // Fall back to old refresh token
    };
  } catch (error) {
    return {
      ...token,
      error: 'RefreshAccessTokenError',
    };
  }
}

export async function getAuthOptions() {
  const prisma = await getPrisma();

  const PrismaAdapter = await safeImport<any>('@next-auth/prisma-adapter');
  const CredentialsProvider = await safeImport<any>('next-auth/providers/credentials');
  const GoogleProvider = await safeImport<any>('next-auth/providers/google');

  const adapter = PrismaAdapter && prisma ? PrismaAdapter.PrismaAdapter?.(prisma) ?? PrismaAdapter(prisma) : undefined;

  const providers: any[] = [];

  if (CredentialsProvider) {
    providers.push(
      CredentialsProvider({
        name: 'Credentials',
        credentials: {
          email: { label: 'Email', type: 'email' },
          password: { label: 'Password', type: 'password' },
        },
        authorize: async (credentials: any) => {
          if (!credentials?.email || !credentials?.password) return null;
          if (!prisma) return null; // No DB available
          const user = await prisma.user.findUnique({
            where: { email: credentials.email },
            include: { accounts: true, sessions: true },
          }).catch(() => null);

          if (!user || !user.password) return null;
          const isValid = await hashCompare(credentials.password, user.password);
          if (!isValid) return null;

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role ?? 'user',
          } as any;
        },
      })
    );
  }

  if (GoogleProvider) {
    providers.push(
      GoogleProvider({
        clientId: process.env.GOOGLE_CLIENT_ID || 'missing',
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'missing',
        allowDangerousEmailAccountLinking: true,
        profile(profile: any) {
          // Ensure a role is present; default to user
          return {
            id: profile.sub,
            name: profile.name,
            email: profile.email,
            image: profile.picture,
            role: 'user',
          } as any;
        },
      })
    );
  }

  return {
    adapter,
    session: { strategy: 'jwt' },
    pages: {
      signIn: '/login',
      error: '/login',
    },
    providers,
    callbacks: {
      async jwt({ token, user, account }: any) {
        // Initial sign in
        if (user) {
          token.id = (user as any).id ?? token.sub;
          token.role = (user as any).role ?? token.role ?? 'user';
        }

        // Persist access token info for OAuth providers
        if (account) {
          token.accessToken = account.access_token ?? token.accessToken;
          token.refreshToken = account.refresh_token ?? token.refreshToken;
          token.accessTokenExpires = account.expires_at ? account.expires_at * 1000 : token.accessTokenExpires;
          token.provider = account.provider ?? token.provider;
        }

        // Handle token refresh if expired and refresh token present
        if (token.accessTokenExpires && Date.now() > token.accessTokenExpires && token.refreshToken && token.provider === 'google') {
          return await refreshGoogleAccessToken(token);
        }

        return token;
      },
      async session({ session, token }: any) {
        if (session?.user) {
          (session.user as any).id = token.id ?? token.sub;
          (session.user as any).role = token.role ?? 'user';
          (session as any).error = token.error;
        }
        return session;
      },
      async signIn({ user, account, profile, email, credentials }: any) {
        // Allow all sign-ins by default; additional linking rules could go here
        return true;
      },
    },
    events: {
      async linkAccount({ user, account, profile }: any) {
        // Could log linking or update user flags
      },
    },
    debug: process.env.NODE_ENV === 'development',
  };
}
