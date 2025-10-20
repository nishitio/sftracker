/* JWT helper (RS256) without external deps */
const crypto = require('crypto');

function base64url(input) {
  const buff = Buffer.isBuffer(input) ? input : Buffer.from(String(input));
  return buff
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function signJwtRS256(header, payload, privateKeyPem) {
  const headerB64 = base64url(JSON.stringify(header));
  const payloadB64 = base64url(JSON.stringify(payload));
  const data = `${headerB64}.${payloadB64}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(data);
  signer.end();
  const signature = signer.sign(privateKeyPem);
  const signatureB64 = base64url(signature);
  return `${data}.${signatureB64}`;
}

module.exports = {
  base64url,
  signJwtRS256,
};
