const assert = require('assert');
const path = require('path');

function test(name, fn) {
  Promise.resolve()
    .then(fn)
    .then(() => console.log(`✓ ${name}`))
    .catch((e) => {
      console.error(`✗ ${name}`);
      console.error(e);
      process.exitCode = 1;
    });
}

// Test env JSON parsing
process.env.GOOGLE_SERVICE_ACCOUNT_JSON = JSON.stringify({
  client_email: 'sa@example.com',
  private_key: '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n',
  token_uri: 'https://oauth2.googleapis.com/token',
});

const creds = require('../src/lib/google/credentials');

test('loads service account from env JSON', () => {
  const sa = creds.loadServiceAccountFromEnv();
  assert.strictEqual(sa.client_email, 'sa@example.com');
  assert(sa.private_key.includes('BEGIN'));
});

// Test JWT base64url
const { base64url, signJwtRS256 } = require('../src/lib/jwt');
test('base64url removes padding', () => {
  const out = base64url(Buffer.from('hello'));
  assert(!out.includes('='));
});

test('DB store create/update/get', () => {
  const store = require('../src/db/store');
  const s = store.createVideoSubmission({
    campaignId: 'c1',
    influencerId: 'i1',
    filename: 'f.mp4',
    mimeType: 'video/mp4',
    size: 100,
    versionName: 'v0001',
    versionFolderId: 'folderX',
    sessionUri: 'http://session',
  });
  assert(s.id && s.status === 'pending');
  const got = store.getVideoSubmission(s.id);
  assert(got && got.id === s.id);
  const upd = store.updateVideoSubmission(s.id, { status: 'uploaded', driveFileId: 'file1' });
  assert(upd.status === 'uploaded' && upd.driveFileId === 'file1');
});

// Test upload session handler with stubs
const drivePath = path.resolve(__dirname, '../src/lib/google/drive.js');
require.cache[drivePath] = { exports: {
  ensureHierarchy: async () => ({ versionName: 'v0001', versionFolderId: 'folder1' }),
  initiateResumableUpload: async () => 'https://uploadsession.example.com/token',
}};

const uploadHandlers = require('../src/server/handlers/upload');

function mockReqRes(body) {
  const req = new (require('stream').Readable)({ read() {} });
  req.headers = { 'x-user-role': 'influencer' };
  req.push(JSON.stringify(body));
  req.push(null);
  const chunks = [];
  const res = {
    statusCode: 200,
    headers: {},
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    end(buf) { this.body = buf && buf.toString('utf8'); },
  };
  return { req, res };
}

test('handleCreateUploadSession validates and returns session', async () => {
  process.env.ALLOWED_VIDEO_MIME_TYPES = 'video/mp4';
  process.env.MAX_UPLOAD_SIZE_MB = '256';
  const { req, res } = mockReqRes({ campaignId: 'c1', influencerId: 'i1', filename: 'v.mp4', mimeType: 'video/mp4', size: 123 });
  await uploadHandlers.handleCreateUploadSession(req, res);
  assert.strictEqual(res.statusCode, 201);
  const json = JSON.parse(res.body);
  assert(json.submissionId && json.sessionUri);
});
