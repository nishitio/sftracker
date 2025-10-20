// Lightweight prisma client loader with graceful fallback when @prisma/client is not installed.

let prismaSingleton: any | null = null;

export async function getPrisma(): Promise<any | null> {
  if (prismaSingleton) return prismaSingleton;
  try {
    const { PrismaClient } = await import('@prisma/client');
    prismaSingleton = new PrismaClient();
    return prismaSingleton;
  } catch {
    // If prisma is not available (e.g., in CI without deps), provide a minimal mock
    prismaSingleton = null;
    return null;
  }
}
