const { getJsonEnv, getEnv } = require('../env');

function normalizePrivateKey(pem) {
  if (!pem) return pem;
  // Support keys stored with literal \n
  if (pem.includes('\\n')) {
    pem = pem.replace(/\\n/g, '\n');
  }
  // Ensure BEGIN/END markers are present
  if (!pem.includes('BEGIN')) return pem;
  return pem;
}

function loadServiceAccountFromEnv() {
  // Primary: GOOGLE_SERVICE_ACCOUNT_JSON
  let json = getJsonEnv('GOOGLE_SERVICE_ACCOUNT_JSON', null);
  if (!json) {
    // Fallback to discrete envs
    const client_email = getEnv('GOOGLE_CLIENT_EMAIL', undefined);
    const private_key = normalizePrivateKey(getEnv('GOOGLE_PRIVATE_KEY', undefined));
    const token_uri = getEnv('GOOGLE_TOKEN_URI', 'https://oauth2.googleapis.com/token');
    if (!client_email || !private_key) {
      throw new Error('Missing GOOGLE_SERVICE_ACCOUNT_JSON or GOOGLE_CLIENT_EMAIL/GOOGLE_PRIVATE_KEY');
    }
    json = {
      type: 'service_account',
      client_email,
      private_key,
      token_uri,
    };
  } else {
    json.private_key = normalizePrivateKey(json.private_key);
  }
  if (!json.client_email || !json.private_key || !json.token_uri) {
    throw new Error('Service account JSON missing client_email/private_key/token_uri');
  }
  return json;
}

module.exports = {
  loadServiceAccountFromEnv,
};
