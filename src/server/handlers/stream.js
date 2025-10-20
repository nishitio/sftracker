const { requireRole } = require('../rbac');
const { getVideoSubmission } = require('../../db/store');
const { streamFileDownload } = require('../../lib/google/drive');

async function handleStreamProxy(req, res, params) {
  try {
    requireRole(req, ['admin']);
    const submissionId = params && params.submissionId;
    if (!submissionId) {
      res.statusCode = 400;
      return res.end('Missing submissionId');
    }
    const submission = getVideoSubmission(submissionId);
    if (!submission || !submission.driveFileId) {
      res.statusCode = 404;
      return res.end('Not found');
    }

    const range = req.headers['range'];
    const upstream = await streamFileDownload({ fileId: submission.driveFileId, range });

    res.statusCode = upstream.statusCode;
    // Forward relevant headers
    const headersToForward = [
      'content-type',
      'content-length',
      'accept-ranges',
      'content-range',
      'cache-control',
      'etag',
      'last-modified',
    ];
    headersToForward.forEach((h) => {
      if (upstream.headers[h]) res.setHeader(h, upstream.headers[h]);
    });

    upstream.on('data', (chunk) => res.write(chunk));
    upstream.on('end', () => res.end());
    upstream.on('error', (err) => {
      res.destroy(err);
    });
  } catch (e) {
    if (e.statusCode === 403) {
      res.statusCode = 403;
      return res.end('Forbidden');
    }
    res.statusCode = 500;
    res.end('Internal error');
  }
}

module.exports = {
  handleStreamProxy,
};
