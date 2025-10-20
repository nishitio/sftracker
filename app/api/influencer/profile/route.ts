import { NextResponse } from 'next/server'
import { getPrisma } from '../../../../lib/db'
import { createInfluencerProfileSchema, updateInfluencerProfileSchema } from '../../../../lib/validation/influencerProfile'
import { triggerNotification } from '../../../../lib/notifications'

async function getToken(req: Request): Promise<any | null> {
  try {
    const { getToken } = await import('next-auth/jwt')
    const token = await getToken({ req: req as any, secret: process.env.NEXTAUTH_SECRET })
    return token as any
  } catch {
    return null
  }
}

function isInfluencerRole(role: string | undefined | null) {
  return role === 'influencer' || role === 'admin'
}

export async function GET(req: Request) {
  const token = await getToken(req)
  if (!token || !isInfluencerRole((token as any)?.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const prisma = await getPrisma()
  if (!prisma) return NextResponse.json({ profile: null })

  const userId = (token as any).id || (token as any).sub
  try {
    const existing = await prisma.influencerProfile.findUnique({ where: { userId } })
    return NextResponse.json({ profile: existing ?? null })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const token = await getToken(req)
  if (!token || !isInfluencerRole((token as any)?.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const prisma = await getPrisma()
  if (!prisma) return NextResponse.json({ error: 'Database unavailable' }, { status: 500 })

  const userId = (token as any).id || (token as any).sub

  let payload: any
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  // Validate using zod; allow both create and update shapes by using update schema then merge userId
  const parsed = updateInfluencerProfileSchema.safeParse(payload)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.error.issues }, { status: 400 })
  }

  const data = parsed.data

  try {
    const existing = await prisma.influencerProfile.findUnique({ where: { userId } })
    let profile
    if (existing) {
      profile = await prisma.influencerProfile.update({ where: { userId }, data })
      await prisma.auditLog.create({
        data: {
          actorId: userId,
          action: 'INFLUENCER_PROFILE_UPDATED',
          entityType: 'InfluencerProfile',
          entityId: profile.id,
          metadata: data,
        },
      })
    } else {
      const createData = createInfluencerProfileSchema.parse({ userId, ...data })
      profile = await prisma.influencerProfile.create({ data: createData })
      await prisma.auditLog.create({
        data: {
          actorId: userId,
          action: 'INFLUENCER_PROFILE_CREATED',
          entityType: 'InfluencerProfile',
          entityId: profile.id,
          metadata: data,
        },
      })
    }

    // Notification placeholder
    await triggerNotification({ userId, type: 'SYSTEM', message: 'Your profile was saved', data: { profileId: profile.id } })

    return NextResponse.json({ profile })
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to save profile' }, { status: 500 })
  }
}
