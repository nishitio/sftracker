# Influencer Campaign Platform - Prisma + MongoDB Setup

This project uses Prisma ORM with a MongoDB Atlas datasource. It defines core domain models and Zod validation schemas for create/update payloads.

## Prerequisites

- MongoDB Atlas cluster (or local MongoDB)
- Node.js 18+

## Configure Environment

1. Copy `.env.sample` to `.env` and fill in your cluster credentials.

```
cp .env.sample .env
```

2. Ensure `DATABASE_URL` has the proper MongoDB connection string, for example:

```
DATABASE_URL="mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/DATABASE?retryWrites=true&w=majority"
```

## Prisma

- Schema: `prisma/schema.prisma`
- Key commands:
  - Format: `npm run prisma:format`
  - Push schema to the database: `npm run prisma:push`
  - Open Prisma Studio: `npm run prisma:studio`
  - Seed data: `npm run prisma:seed`

We use `prisma db push` (not migrations) for MongoDB as recommended for schema synchronization.

## Seeding

The seed script (`prisma/seed.ts`) will:
- Create an initial admin user (`ADMIN_EMAIL` env or `admin@example.com` by default)
- Create a sample campaign and memberships
- Create a sample influencer user and profile
- Leaves a TODO for Stripe hooks to be implemented later

Run:

```
npm run prisma:seed
```

You can verify the data in Prisma Studio:

```
npm run prisma:studio
```

## Validation Schemas

Zod schemas for validating create/update payloads live under `lib/validation`.

- Shared enums and helpers: `lib/validation/shared.ts`
- User, Account, InfluencerProfile, Campaign, CampaignMembership, ScriptSubmission, ScriptComment, VideoSubmission, VideoComment, PostingSchedule, Notification, AuditLog schemas are exported from `lib/validation/index.ts`.

Several helpers expose role-aware factory functions like `createUserSchemaFor({ role })`, which can be used to apply role-based restrictions in controllers/services.

## Scripts

- `npm run prisma:format` – format Prisma schema
- `npm run prisma:push` – push schema changes to MongoDB
- `npm run prisma:seed` – run seed script
- `npm run prisma:studio` – open Prisma Studio

## Notes

- Monetary amounts are stored as integer cents (e.g., `budgetCents`) to avoid floating point issues.
- MongoDB relations are virtual (not enforced at DB level); Prisma relations configure how the client joins related documents.
- Use the Zod schemas to validate incoming requests before calling Prisma.
