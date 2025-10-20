import 'dotenv/config';
import { PrismaClient, UserRole, CampaignStatus, CampaignMemberRole, MembershipStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1) Ensure admin user exists
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: 'Admin',
      roles: [UserRole.ADMIN],
      imageUrl: undefined,
    },
  });
  console.log(`Admin user ready: ${admin.email} (${admin.id})`);

  // 2) Create a sample campaign owned by admin
  const sampleCampaign = await prisma.campaign.create({
    data: {
      title: 'Launch: Creator Partner Program',
      brandName: 'Acme Co.',
      description: 'Sample campaign to onboard creators and test workflow.',
      status: CampaignStatus.DRAFT,
      budgetCents: 500000, // $5,000.00
      createdBy: { connect: { id: admin.id } },
      startDate: new Date(),
    },
  });
  console.log(`Sample campaign created: ${sampleCampaign.title} (${sampleCampaign.id})`);

  // 3) Add admin as campaign manager
  await prisma.campaignMembership.upsert({
    where: { campaignId_userId: { campaignId: sampleCampaign.id, userId: admin.id } },
    update: { status: MembershipStatus.ACCEPTED },
    create: {
      campaign: { connect: { id: sampleCampaign.id } },
      user: { connect: { id: admin.id } },
      role: CampaignMemberRole.MANAGER,
      status: MembershipStatus.ACCEPTED,
    },
  });
  console.log('Admin assigned as campaign manager');

  // 4) Seed an example influencer user and membership
  const influencer = await prisma.user.upsert({
    where: { email: 'influencer@example.com' },
    update: {},
    create: {
      email: 'influencer@example.com',
      name: 'Influencer',
      roles: [UserRole.INFLUENCER],
    },
  });

  await prisma.influencerProfile.upsert({
    where: { userId: influencer.id },
    update: {},
    create: {
      user: { connect: { id: influencer.id } },
      displayName: 'Influencer One',
      niches: ['tech', 'reviews'],
      bio: 'Early adopter and content creator.',
    },
  });

  await prisma.campaignMembership.upsert({
    where: { campaignId_userId: { campaignId: sampleCampaign.id, userId: influencer.id } },
    update: { status: MembershipStatus.ACCEPTED },
    create: {
      campaign: { connect: { id: sampleCampaign.id } },
      user: { connect: { id: influencer.id } },
      role: CampaignMemberRole.CREATOR,
      status: MembershipStatus.INVITED,
    },
  });
  console.log('Influencer added to sample campaign');

  // 5) TODO: Integrate Stripe hooks during campaign creation and membership acceptance
  // This will be implemented when billing is connected.

  console.log('Seeding complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
