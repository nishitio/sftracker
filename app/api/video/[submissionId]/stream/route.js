import { NextResponse } from 'next/server';
import { getVideoSubmission } from '../../../../../src/db/store';
import { streamFileDownload } from '../../../../../src/lib/google/drive';

export async function GET(req, { params }) {
  const role = req.headers.get('x-user-role') || 'guest';
  if (role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { submissionId } = params || {};
  const submission = getVideoSubmission(submissionId);
  if (!submission || !submission.driveFileId) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const range = req.headers.get('range') || undefined;
  const upstream = await streamFileDownload({ fileId: submission.driveFileId, range });

  const headers = new Headers();
  ['content-type', 'content-length', 'accept-ranges', 'content-range', 'cache-control', 'etag', 'last-modified'].forEach((h) => {
    if (upstream.headers[h]) headers.set(h, upstream.headers[h]);
  });

  return new NextResponse(upstream, { status: upstream.statusCode, headers });
}
