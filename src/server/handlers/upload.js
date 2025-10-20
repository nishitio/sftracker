const { requireRole } = require('../rbac');
const { getEnv, getIntEnv } = require('../../lib/env');
const { ensureHierarchy, initiateResumableUpload, putResumableChunk } = require('../../lib/google/drive');
const { createVideoSubmission, updateVideoSubmission, getVideoSubmission } = require('../../db/store');
const { notifySubmissionUploaded } = require('../events');

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk.toString('utf8');
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(data || '{}'));
      } catch (e) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function readBuffer(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function badRequest(res, message) {
  res.statusCode = 400;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: message }));
}

function ok(res, payload) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function created(res, payload) {
  res.statusCode = 201;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function serverError(res, message) {
  res.statusCode = 500;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: message }));
}

function parseAllowedMimeTypes() {
  const raw = getEnv('ALLOWED_VIDEO_MIME_TYPES', 'video/mp4,video/quicktime,video/x-matroska');
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

async function handleCreateUploadSession(req, res) {
  try {
    requireRole(req, ['influencer', 'admin']);
    const body = await readJsonBody(req);
    const { campaignId, influencerId, filename, mimeType, size } = body || {};

    if (!campaignId || !influencerId || !filename || !mimeType || !size) {
      return badRequest(res, 'Missing campaignId, influencerId, filename, mimeType, size');
    }

    const max = getIntEnv('MAX_UPLOAD_SIZE_MB', 2048) * 1024 * 1024;
    const allowed = parseAllowedMimeTypes();
    if (size > max) return badRequest(res, `File too large. Max ${max} bytes`);
    if (!allowed.includes(mimeType)) return badRequest(res, `Mime type not allowed`);

    const hierarchy = await ensureHierarchy({ campaignId, influencerId });

    const metadata = {
      name: filename,
      mimeType,
      parents: [hierarchy.versionFolderId],
      // To ensure it goes to the shared drive context (parents controls this)
      // You may include additional fields like description if desired
    };

    const sessionUri = await initiateResumableUpload(metadata, {
      contentType: mimeType,
      contentLength: size,
    });

    const submission = createVideoSubmission({
      campaignId,
      influencerId,
      filename,
      mimeType,
      size,
      versionName: hierarchy.versionName,
      versionFolderId: hierarchy.versionFolderId,
      sessionUri,
    });

    return created(res, { submissionId: submission.id, sessionUri });
  } catch (e) {
    if (e.statusCode) {
      res.statusCode = e.statusCode;
      return res.end(JSON.stringify({ error: e.message }));
    }
    return serverError(res, e.message || 'Internal error');
  }
}

async function handleUploadProxy(req, res, params) {
  try {
    requireRole(req, ['influencer', 'admin']);

    const submissionId = params && params.submissionId;
    if (!submissionId) return badRequest(res, 'Missing submissionId');
    const submission = getVideoSubmission(submissionId);
    if (!submission) return badRequest(res, 'Submission not found');
    if (!submission.sessionUri) return badRequest(res, 'Session URI not found');

    const buffer = await readBuffer(req);
    const size = submission.size;
    if (buffer.length !== size) {
      // Allow mismatch when request length known
      // If Content-Length header exists, prefer it
      const reqLen = parseInt(req.headers['content-length'] || '0', 10);
      if (reqLen && reqLen === buffer.length) {
        // ok
      } else {
        // Best effort check, proceed
      }
    }

    const resp = await putResumableChunk({
      uploadUrl: submission.sessionUri,
      buffer,
      start: 0,
      end: size - 1,
      size,
      contentType: submission.mimeType,
    });

    if (resp.status === 200 || resp.status === 201) {
      let json = null;
      try { json = JSON.parse(resp.body); } catch (_) {}
      const driveFileId = json && json.id ? json.id : null;
      const updated = updateVideoSubmission(submissionId, { status: 'uploaded', driveFileId });
      if (updated) {
        try { notifySubmissionUploaded(updated); } catch (_) {}
      }
      return ok(res, { status: 'uploaded', driveFileId });
    }

    // 308 Resume Incomplete indicates more chunks required
    if (resp.status === 308) {
      // For simplicity, this sample does one-shot uploads. In real apps, you would continue sending chunks.
      return ok(res, { status: 'resume_incomplete', range: resp.headers['range'] });
    }

    res.statusCode = resp.status || 500;
    res.end(resp.body || 'Upload failed');
  } catch (e) {
    if (e.statusCode) {
      res.statusCode = e.statusCode;
      return res.end(JSON.stringify({ error: e.message }));
    }
    return serverError(res, e.message || 'Internal error');
  }
}

module.exports = {
  handleCreateUploadSession,
  handleUploadProxy,
};
