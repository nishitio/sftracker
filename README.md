# Deployment Readiness and Operational Docs

This repository is configured for fast deployment to Vercel with the core operational hooks you need to run the app in production. It includes:

- Vercel configuration (vercel.json)
- Documented environment variables (.env.example)
- Health check endpoint (/api/health and /healthz)
- Basic monitoring hooks (AuditLog placeholder)
- CI pipeline for unit and integration test commands
- Seed script placeholder
- Setup guides for OAuth (Google), Google Drive (service account), and Pusher
- TODO placeholders for Stripe Connect integration (does not affect build)

Note: Core app features and UI are out-of-scope here; this ticket focuses on deployment readiness and operations. The serverless function endpoints provided can be used standalone or alongside a full application (e.g., Next.js, Express) in the same repo.

## Prerequisites

- Node.js 18+
- npm (bundled with Node) or pnpm/yarn if you prefer
- Vercel account and Vercel CLI (optional for local serverless dev)
- A PostgreSQL database (local or hosted) if your app needs persistence
- Third-party accounts (optional to start):
  - Google Cloud (OAuth + Drive)
  - Pusher
  - Stripe (Connect) – TODO

## Getting Started (Local Development)

1) Clone and install dependencies

```
# From your workspace
npm install
```

2) Configure environment

```
cp .env.example .env
# Fill in values as needed; you can start with minimal variables
```

3) Seed data (optional, placeholder)

```
npm run seed
```

4) Run locally

- To run the serverless functions with Vercel:

```
# Requires Vercel CLI: npm i -g vercel
vercel dev
```

- Health check will be available at:
  - http://localhost:3000/api/health
  - http://localhost:3000/healthz (rewrites to /api/health)

If you have an existing app server (Next.js, Express), keep using your app’s dev command and treat /api/* here as Vercel functions that can be colocated with your app.

## Environment Variables

See .env.example for a complete list. Key variables:

- Database
  - DATABASE_URL

- Google OAuth
  - GOOGLE_CLIENT_ID
  - GOOGLE_CLIENT_SECRET

- Google Drive (Service Account)
  - GOOGLE_SERVICE_ACCOUNT_EMAIL
  - GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY (ensure newlines are preserved; use \n in .env)

- Pusher
  - PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, PUSHER_CLUSTER
  - NEXT_PUBLIC_PUSHER_KEY, NEXT_PUBLIC_PUSHER_CLUSTER (client-side)

- Stripe (Connect) – TODO: Placed as placeholders only
  - STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_CONNECT_CLIENT_ID

Additional runtime variables used in some environments:

- APP_URL – canonical application URL
- NODE_ENV – set to production in Vercel

## Vercel Deployment

This repo ships with vercel.json to standardize deployments.

- Build command: npm run build (no-op for API-only projects; customize for your framework)
- Functions runtime: Node.js 18, with modest memory/timeout defaults
- Health check path: /healthz -> /api/health
- Environment variables: referenced via Vercel Secrets in vercel.json

Steps:

1) Create secrets in Vercel for required env vars

```
# Example secret setup (choose only those you use)
vercel secrets add database-url "postgresql://USER:PASS@HOST:5432/DB"
vercel secrets add pusher-app-id "..."
vercel secrets add pusher-key "..."
vercel secrets add pusher-secret "..."
vercel secrets add pusher-cluster "..."
vercel secrets add google-client-id "..."
vercel secrets add google-client-secret "..."
vercel secrets add google-service-account-email "..."
vercel secrets add google-service-account-private-key "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
# Stripe (Connect) – placeholders
vercel secrets add stripe-secret-key "sk_live_..."
vercel secrets add stripe-webhook-secret "whsec_..."
vercel secrets add stripe-connect-client-id "ca_..."
```

2) Connect your Git repository to Vercel

3) Trigger a deploy – Vercel will use vercel.json and pick up the env vars from project settings

## Health Check and Monitoring

- Health endpoint: /api/health (and /healthz)
  - Returns JSON with status ok/degraded, uptime, commit SHA if available, region, and any missing environment variables
  - Always returns HTTP 200 for load balancers; customize if you prefer a failing status code when degraded
- Basic monitoring hook: lib/auditLog.js
  - logEvent(event, meta) logs to stdout as a placeholder
  - The health endpoint logs an audit event health_check on each hit

You can replace AuditLog implementation later to persist to your DB or a third-party sink (e.g., Datadog, ELK, Cloud Logging, Sentry breadcrumbs).

## OAuth (Google) Setup

If you use Google OAuth for authentication:

1) Create OAuth credentials in Google Cloud Console

- Application type: Web application
- Authorized redirect URI (example):
  - http://localhost:3000/api/auth/callback/google – for NextAuth.js
  - Adjust to match your auth library/server routes if not using NextAuth.js

2) Add the credentials to .env and to Vercel env/secrets

- GOOGLE_CLIENT_ID
- GOOGLE_CLIENT_SECRET

3) In production, add your Vercel domain’s callback URL(s)

## Google Drive (Service Account) Setup

If your app needs Drive access (uploading/reading documents):

1) Create a Service Account with Drive API enabled
2) Create and download a JSON key; extract:

- client_email → GOOGLE_SERVICE_ACCOUNT_EMAIL
- private_key → GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY (remember to escape newlines as \n in .env)

3) If your app needs access to a specific Drive or Shared Drive, share the folder or drive with the service account email
4) Use the service account to authorize Drive operations in your backend

## Pusher Configuration

1) Create a Pusher app from the Pusher dashboard
2) Set the following variables in .env and Vercel:

- PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, PUSHER_CLUSTER
- NEXT_PUBLIC_PUSHER_KEY, NEXT_PUBLIC_PUSHER_CLUSTER (for client-side usage)

3) Use the credentials in your real-time features (server to trigger events, client to subscribe)

## Stripe Connect (TODO)

Stripe Connect integration is intentionally left as a TODO placeholder and should not affect the current build or deploy.

Planned work (non-breaking placeholders already exist in env examples and vercel.json):

- Add Stripe server SDK, webhook handler, and Connect onboarding endpoints
- Securely handle STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET via Vercel env/secrets
- Add STRIPE_CONNECT_CLIENT_ID for OAuth-based account connections
- Implement idempotent webhook processing and audit logging for payouts, transfers, and disputes

## Continuous Integration (CI)

A GitHub Actions workflow is included at .github/workflows/ci.yml. It ensures the following commands are exercised in CI:

- npm run lint
- npm run typecheck
- npm run test:unit
- npm run test:integration

By default (in this ticket), these commands are placeholders and return success. Replace them with your real lint/test tooling (ESLint/Jest/Vitest/Playwright/etc.) and add your test suites under test or __tests__.

## Code Structure (minimal for this ticket)

- api/health.js – Serverless function for readiness and liveness checks
- lib/auditLog.js – Basic AuditLog placeholder utility
- scripts/seed.js – Seed script placeholder
- vercel.json – Deployment configuration
- .env.example – Environment variables to configure

## Troubleshooting

- Health check returns degraded
  - Check missingEnv array in response
  - Ensure all required secrets are set in Vercel Project → Settings → Environment Variables (or via vercel secrets add)
- Google private key in .env
  - Replace literal newlines with \n
- Vercel function cold starts
  - Keep functions small and stateless; provision memory/duration in vercel.json if needed

## License

MIT
