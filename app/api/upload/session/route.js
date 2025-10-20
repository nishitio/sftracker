import { NextResponse } from 'next/server';
import { ensureHierarchy, initiateResumableUpload } from '../../../../src/lib/google/drive';
import { createVideoSubmission } from '../../../../src/db/store';

function getHeader(req, name) {
  return req.headers.get(name);
}

function requireRole(req, roles) {
  const role = getHeader(req, 'x-user-role') || 'guest';
  if (!roles.includes(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
}

export async function POST(req) {
  const forbid = requireRole(req, ['influencer', 'admin']);
  if (forbid) return forbid;

  const body = await req.json();
  const { campaignId, influencerId, filename, mimeType, size } = body || {};
  if (!campaignId || !influencerId || !filename || !mimeType || !size) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }

  const hierarchy = await ensureHierarchy({ campaignId, influencerId });
  const metadata = { name: filename, mimeType, parents: [hierarchy.versionFolderId] };
  const sessionUri = await initiateResumableUpload(metadata, { contentType: mimeType, contentLength: size });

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

  return NextResponse.json({ submissionId: submission.id, sessionUri }, { status: 201 });
}
