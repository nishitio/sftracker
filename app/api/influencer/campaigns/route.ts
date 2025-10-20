import { NextResponse } from 'next/server'
import { getPrisma } from '../../../../lib/db'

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
  if (!prisma) return NextResponse.json({ campaigns: [] })

  const userId = (token as any).id || (token as any).sub

  try {
    const [memberships, activeCampaigns] = await Promise.all([
      prisma.campaignMembership.findMany({ where: { userId } }),
      prisma.campaign.findMany({ where: { status: 'ACTIVE' } }),
    ])

    const membershipByCampaign: Record<string, any> = {}
    for (const m of memberships) membershipByCampaign[m.campaignId] = m

    const campaigns = activeCampaigns.map((c) => ({
      id: c.id,
      title: c.title,
      brandName: c.brandName,
      description: c.description,
      status: c.status,
      membership: membershipByCampaign[c.id] || null,
    }))

    return NextResponse.json({ campaigns })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to load campaigns' }, { status: 500 })
  }
}
