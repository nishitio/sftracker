import { NextResponse } from 'next/server'
import { getPrisma } from '../../../../../lib/db'
import { objectId } from '../../../../../lib/validation/shared'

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

export async function GET(req: Request, ctx: { params: { id: string } }) {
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
    const membership = await prisma.campaignMembership.findFirst({ where: { campaignId, userId, status: 'ACCEPTED' } })
    if (!membership) {
      return NextResponse.json({ error: 'Not a member' }, { status: 403 })
    }

    const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } })
    if (!campaign) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // Return brief details
    return NextResponse.json({
      campaign: {
        id: campaign.id,
        title: campaign.title,
        brandName: campaign.brandName,
        description: campaign.description,
        status: campaign.status,
        startDate: campaign.startDate,
        endDate: campaign.endDate,
      },
      membership,
    })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to load campaign' }, { status: 500 })
  }
}
