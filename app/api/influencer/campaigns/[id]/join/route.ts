import { NextResponse } from 'next/server'
import { getPrisma } from '../../../../../../lib/db'
import { objectId } from '../../../../../../lib/validation/shared'
import { triggerNotification } from '../../../../../../lib/notifications'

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

export async function POST(req: Request, ctx: { params: { id: string } }) {
  const token = await getToken(req)
  if (!token || !isInfluencerRole((token as any)?.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const prisma = await getPrisma()
  if (!prisma) return NextResponse.json({ error: 'Database unavailable' }, { status: 500 })

  const userId = (token as any).id || (token as any).sub
  const campaignId = ctx.params.id

  const idCheck = objectId().safeParse(campaignId)
  if (!idCheck.success) {
    return NextResponse.json({ error: 'Invalid campaign id' }, { status: 400 })
  }

  try {
    const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } })
    if (!campaign || campaign.status !== 'ACTIVE') {
      return NextResponse.json({ error: 'Campaign not available' }, { status: 404 })
    }

    const existing = await prisma.campaignMembership.findFirst({ where: { campaignId, userId } })
    if (existing) {
      if (existing.status === 'ACCEPTED') {
        await prisma.auditLog.create({
          data: {
            actorId: userId,
            action: 'CAMPAIGN_JOIN_DUPLICATE',
            entityType: 'Campaign',
            entityId: campaignId,
            metadata: { membershipId: existing.id },
          },
        })
        return NextResponse.json({ ok: true, membership: existing, message: 'already_joined' })
      }
      const updated = await prisma.campaignMembership.update({ where: { id: existing.id }, data: { status: 'ACCEPTED' } })
      await prisma.auditLog.create({
        data: {
          actorId: userId,
          action: 'CAMPAIGN_JOIN_ACCEPTED',
          entityType: 'Campaign',
          entityId: campaignId,
          metadata: { membershipId: updated.id, previousStatus: existing.status },
        },
      })
      await triggerNotification({ userId, type: 'SYSTEM', message: 'Joined campaign', data: { campaignId } })
      return NextResponse.json({ ok: true, membership: updated })
    }

    const membership = await prisma.campaignMembership.create({
      data: {
        campaignId,
        userId,
        role: 'CREATOR',
        status: 'ACCEPTED',
      },
    })

    await prisma.auditLog.create({
      data: {
        actorId: userId,
        action: 'CAMPAIGN_JOINED',
        entityType: 'Campaign',
        entityId: campaignId,
        metadata: { membershipId: membership.id },
      },
    })

    await triggerNotification({ userId, type: 'SYSTEM', message: 'Joined campaign', data: { campaignId } })

    return NextResponse.json({ ok: true, membership })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to join campaign' }, { status: 500 })
  }
}
