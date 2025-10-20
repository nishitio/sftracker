const https = require('https');
const { signJwtRS256 } = require('../jwt');
const { loadServiceAccountFromEnv } = require('./credentials');

function httpPostForm(url, body) {
  return new Promise((resolve, reject) => {
    const data = new URLSearchParams(body).toString();
    const u = new URL(url);
    const options = {
      method: 'POST',
      hostname: u.hostname,
      path: u.pathname + (u.search || ''),
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(data),
      },
    };
    const req = https.request(options, (res) => {
      let chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8');
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            const json = JSON.parse(body);
            resolve(json);
          } catch (e) {
            reject(new Error('Invalid JSON from token endpoint'));
          }
        } else {
          reject(new Error(`Token request failed: ${res.statusCode} ${body}`));
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

let cachedToken = null;

async function getAccessToken(scopes = ['https://www.googleapis.com/auth/drive']) {
  const sa = loadServiceAccountFromEnv();
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.exp > now + 60) {
    return cachedToken.token;
  }
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: sa.client_email,
    scope: Array.isArray(scopes) ? scopes.join(' ') : String(scopes),
    aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  };
  const assertion = signJwtRS256(header, payload, sa.private_key);
  const tokenResponse = await httpPostForm(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });
  const token = tokenResponse.access_token;
  const exp = now + (tokenResponse.expires_in || 3600);
  cachedToken = { token, exp };
  return token;
}

module.exports = {
  getAccessToken,
};
