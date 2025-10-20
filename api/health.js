// Vercel Serverless Function for health checks.
// GET /api/health
const { logEvent } = require('../lib/auditLog');

module.exports = async (req, res) => {
  const started = Date.now();
  // Basic readiness checks: env present, process uptime ok
  const requiredEnv = [
    // Core
    'NODE_ENV',
    // Optional third-party integrations
    'PUSHER_APP_ID',
    'PUSHER_KEY',
    'PUSHER_SECRET',
    'PUSHER_CLUSTER',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'GOOGLE_SERVICE_ACCOUNT_EMAIL',
    'GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY',
    // Database placeholder
    'DATABASE_URL'
  ];

  const missing = requiredEnv.filter((k) => !process.env[k]);
  const uptime = process.uptime();

  const status = missing.length === 0 ? 'ok' : 'degraded';
  const body = {
    status,
    uptime,
    version: process.env.VERCEL_GIT_COMMIT_SHA || 'dev',
    region: process.env.VERCEL_REGION || process.env.FLY_REGION || 'local',
    missingEnv: missing
  };

  try {
    logEvent('health_check', { status, missing, uptime });
  } catch (_) {
    // ignore
  }

  const took = Date.now() - started;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.status(missing.length ? 200 : 200).json({ ...body, took });
};
