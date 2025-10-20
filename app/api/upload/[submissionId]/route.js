import { NextResponse } from 'next/server';
import { getVideoSubmission, updateVideoSubmission } from '../../../../src/db/store';
import { putResumableChunk } from '../../../../src/lib/google/drive';

function getHeader(req, name) {
  return req.headers.get(name);
}

function requireRole(req, roles) {
  const role = getHeader(req, 'x-user-role') || 'guest';
  if (!roles.includes(role)) return false;
  return true;
}

export async function POST(req, { params }) {
  if (!requireRole(req, ['influencer', 'admin'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { submissionId } = params || {};
  const submission = getVideoSubmission(submissionId);
  if (!submission || !submission.sessionUri) {
    return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
  }
  const arrayBuffer = await req.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const size = submission.size;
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
    try { json = JSON.parse(resp.body); } catch {}
    const driveFileId = json && json.id ? json.id : null;
    updateVideoSubmission(submissionId, { status: 'uploaded', driveFileId });
    return NextResponse.json({ status: 'uploaded', driveFileId });
  }
  if (resp.status === 308) {
    return NextResponse.json({ status: 'resume_incomplete', range: resp.headers['range'] });
  }
  return new NextResponse(resp.body || 'Upload failed', { status: resp.status || 500 });
}
