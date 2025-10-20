const https = require('https');
const { getAccessToken } = require('./auth');
const { getEnv } = require('../env');

function driveApiRequest(method, path, { query = {}, headers = {}, body = null } = {}) {
  return new Promise(async (resolve, reject) => {
    try {
      const token = await getAccessToken();
      const u = new URL(`https://www.googleapis.com/drive/v3${path}`);
      Object.entries(query).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, String(v));
      });
      const options = {
        method,
        hostname: u.hostname,
        path: u.pathname + (u.search || ''),
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...headers,
        },
      };
      const req = https.request(options, (res) => {
        let chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          const text = buf.toString('utf8');
          const contentType = res.headers['content-type'] || '';
          const result = {
            status: res.statusCode,
            headers: res.headers,
            body: buf,
            json: () => {
              if (contentType.includes('application/json')) return JSON.parse(text);
              try { return JSON.parse(text); } catch (e) { return null; }
            },
            text: () => text,
          };
          resolve(result);
        });
      });
      req.on('error', reject);
      if (body) {
        const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
        req.write(data);
      }
      req.end();
    } catch (e) {
      reject(e);
    }
  });
}

async function filesList({ q, pageSize = 10, fields = 'files(id,name,parents,mimeType)', driveId, includeItemsFromAllDrives = true, supportsAllDrives = true, corpora = 'drive' }) {
  const query = { q, pageSize, fields, includeItemsFromAllDrives, supportsAllDrives };
  if (driveId) {
    query.corpora = corpora;
    query.driveId = driveId;
  }
  const res = await driveApiRequest('GET', '/files', { query });
  if (res.status >= 200 && res.status < 300) {
    return res.json();
  }
  throw new Error(`Drive files list failed: ${res.status} ${res.text()}`);
}

async function filesCreate(metadata, { uploadType = 'multipart', mediaBuffer, mediaMimeType } = {}) {
  const token = await getAccessToken();
  const u = new URL('https://www.googleapis.com/upload/drive/v3/files');
  u.searchParams.set('supportsAllDrives', 'true');
  u.searchParams.set('uploadType', uploadType);

  if (uploadType === 'multipart') {
    const boundary = '-------314159265358979323846';
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelim = `\r\n--${boundary}--`;
    const meta = Buffer.from(JSON.stringify(metadata), 'utf8');
    const p1 = Buffer.from(
      `Content-Type: application/json; charset=UTF-8\r\n\r\n${meta.toString('utf8')}`,
      'utf8'
    );
    const p2 = Buffer.from(
      `\r\n--${boundary}\r\nContent-Type: ${mediaMimeType || 'application/octet-stream'}\r\n\r\n`,
      'utf8'
    );
    const body = Buffer.concat([
      Buffer.from(`--${boundary}\r\n`, 'utf8'),
      p1,
      p2,
      mediaBuffer || Buffer.alloc(0),
      Buffer.from(closeDelim, 'utf8'),
    ]);
    const options = {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': Buffer.byteLength(body),
      },
    };
    const res = await new Promise((resolve, reject) => {
      const req = https.request(
        {
          method: options.method,
          hostname: u.hostname,
          path: u.pathname + (u.search || ''),
          headers: options.headers,
        },
        (resp) => {
          let chunks = [];
          resp.on('data', (c) => chunks.push(c));
          resp.on('end', () => {
            const text = Buffer.concat(chunks).toString('utf8');
            resolve({ status: resp.statusCode, text });
          });
        }
      );
      req.on('error', reject);
      req.write(body);
      req.end();
    });
    if (res.status >= 200 && res.status < 300) {
      return JSON.parse(res.text);
    }
    throw new Error(`Drive files create multipart failed: ${res.status} ${res.text}`);
  }
  throw new Error('Unsupported uploadType');
}

async function initiateResumableUpload(metadata, { contentType, contentLength }) {
  const token = await getAccessToken();
  const u = new URL('https://www.googleapis.com/upload/drive/v3/files');
  u.searchParams.set('uploadType', 'resumable');
  u.searchParams.set('supportsAllDrives', 'true');

  const res = await new Promise((resolve, reject) => {
    const req = https.request(
      {
        method: 'POST',
        hostname: u.hostname,
        path: u.pathname + (u.search || ''),
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Upload-Content-Type': contentType,
          ...(contentLength ? { 'X-Upload-Content-Length': String(contentLength) } : {}),
          'Content-Type': 'application/json; charset=UTF-8',
        },
      },
      (resp) => {
        let chunks = [];
        resp.on('data', (c) => chunks.push(c));
        resp.on('end', () => {
          const location = resp.headers['location'];
          resolve({ status: resp.statusCode, location, body: Buffer.concat(chunks).toString('utf8') });
        });
      }
    );
    req.on('error', reject);
    req.write(JSON.stringify(metadata));
    req.end();
  });

  if (res.status >= 200 && res.status < 300 && res.location) {
    return res.location;
  }
  throw new Error(`Failed to initiate resumable upload: ${res.status} ${res.body}`);
}

async function putResumableChunk({ uploadUrl, buffer, start, end, size, contentType }) {
  const token = await getAccessToken();
  const u = new URL(uploadUrl);

  const res = await new Promise((resolve, reject) => {
    const req = https.request(
      {
        method: 'PUT',
        hostname: u.hostname,
        path: u.pathname + (u.search || ''),
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': contentType || 'application/octet-stream',
          'Content-Length': String(end - start + 1),
          'Content-Range': `bytes ${start}-${end}/${size}`,
        },
      },
      (resp) => {
        let chunks = [];
        resp.on('data', (c) => chunks.push(c));
        resp.on('end', () => {
          const body = Buffer.concat(chunks).toString('utf8');
          resolve({ status: resp.statusCode, headers: resp.headers, body });
        });
      }
    );
    req.on('error', reject);
    req.write(buffer.subarray(start, end + 1));
    req.end();
  });

  return res;
}

async function streamFileDownload({ fileId, range }) {
  const token = await getAccessToken();
  const u = new URL(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`);
  u.searchParams.set('alt', 'media');
  u.searchParams.set('supportsAllDrives', 'true');

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        method: 'GET',
        hostname: u.hostname,
        path: u.pathname + (u.search || ''),
        headers: {
          Authorization: `Bearer ${token}`,
          ...(range ? { Range: range } : {}),
        },
      },
      (resp) => {
        resolve(resp);
      }
    );
    req.on('error', reject);
    req.end();
  });
}

async function findOrCreateFolder({ name, parentId, driveId }) {
  const q = `name='${name.replace(/'/g, "\\'")}' and mimeType='application/vnd.google-apps.folder' and '${parentId}' in parents and trashed=false`;
  const list = await filesList({ q, pageSize: 1, fields: 'files(id,name)', driveId });
  if (list.files && list.files.length > 0) return list.files[0];
  // Create
  const meta = {
    name,
    mimeType: 'application/vnd.google-apps.folder',
    parents: [parentId],
  };
  const created = await filesCreate(meta, { uploadType: 'multipart', mediaBuffer: Buffer.alloc(0), mediaMimeType: 'application/octet-stream' });
  return created;
}

async function ensureHierarchy({ campaignId, influencerId }) {
  const driveId = getEnv('GOOGLE_SHARED_DRIVE_ID');
  const rootId = getEnv('GOOGLE_DRIVE_ROOT_FOLDER_ID');
  if (!driveId || !rootId) throw new Error('Missing GOOGLE_SHARED_DRIVE_ID/GOOGLE_DRIVE_ROOT_FOLDER_ID');

  const campaignFolder = await findOrCreateFolder({ name: `campaign_${campaignId}`, parentId: rootId, driveId });
  const influencerFolder = await findOrCreateFolder({ name: `influencer_${influencerId}`, parentId: campaignFolder.id, driveId });
  const submissionsFolder = await findOrCreateFolder({ name: 'submissions', parentId: influencerFolder.id, driveId });

  // Determine next version folder name
  const q = `mimeType='application/vnd.google-apps.folder' and '${submissionsFolder.id}' in parents and trashed=false`;
  const list = await filesList({ q, pageSize: 100, fields: 'files(id,name)', driveId });
  const versions = (list.files || [])
    .map((f) => f.name)
    .filter((n) => /^v\d{4}$/.test(n))
    .sort();
  let nextIdx = 1;
  if (versions.length > 0) {
    const last = versions[versions.length - 1];
    nextIdx = parseInt(last.slice(1), 10) + 1;
  }
  const versionName = `v${String(nextIdx).padStart(4, '0')}`;
  const versionFolder = await findOrCreateFolder({ name: versionName, parentId: submissionsFolder.id, driveId });

  return {
    driveId,
    rootId,
    campaignFolderId: campaignFolder.id,
    influencerFolderId: influencerFolder.id,
    submissionsFolderId: submissionsFolder.id,
    versionFolderId: versionFolder.id,
    versionName,
  };
}

module.exports = {
  driveApiRequest,
  filesList,
  filesCreate,
  initiateResumableUpload,
  putResumableChunk,
  streamFileDownload,
  findOrCreateFolder,
  ensureHierarchy,
};
