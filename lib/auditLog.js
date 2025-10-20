// Simple AuditLog placeholder. Replace with real persistence (DB or 3rd party) later.
const redact = (value) => {
  if (value == null) return value;
  const str = String(value);
  if (str.length <= 4) return '***';
  return `${str.slice(0, 2)}***${str.slice(-2)}`;
};

function logEvent(event, meta = {}) {
  try {
    const payload = {
      ts: new Date().toISOString(),
      event,
      meta
    };
    // eslint-disable-next-line no-console
    console.log(`[AuditLog] ${JSON.stringify(payload)}`);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('[AuditLog] Failed to log event', e);
  }
}

function logSecurity(event, meta = {}) {
  logEvent(`security:${event}`, meta);
}

module.exports = { logEvent, logSecurity, redact };
