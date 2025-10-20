# Google Drive integration for campaign assets

This repository contains server-side utilities and route handlers to upload and stream campaign asset videos to/from Google Drive (Shared Drives) using a service account. It is framework-agnostic code written in plain Node.js and can be wired into your web framework (Next.js API Route Handlers, Express, etc.).

What’s included:
- Service Account credentials loader (JSON from env) and access token minting (JWT) without external dependencies.
- Google Drive helper to work with Shared Drives and manage a campaign/influencer/versioned folder hierarchy.
- Resumable upload session creator and streaming upload proxy (suitable for files > 100MB).
- Secure streaming proxy route for admins to review uploaded videos without exposing raw Drive URLs.
- Minimal in-repo JSON persistence to simulate the `VideoSubmission` entity.

Folder hierarchy in the Shared Drive:
- {ROOT_FOLDER_ID}/campaign_{campaignId}/influencer_{influencerId}/submissions/v{####}/video.mp4

Note on frameworks:
- You can adapt the route handlers provided under `src/server/handlers` to your server framework.
- For Next.js App Router (route handlers), map the handlers to `app/api/upload/session/route.ts`, `app/api/upload/[submissionId]/route.ts`, and `app/api/video/[submissionId]/stream/route.ts`.

Environment variables
Copy `.env.sample` to your environment and fill in values.

- GOOGLE_SERVICE_ACCOUNT_JSON: Entire service account JSON string. Keep newlines in the private key; if stored with `\n`, this code will fix it automatically.
- GOOGLE_SHARED_DRIVE_ID: The Shared Drive ID where assets live.
- GOOGLE_DRIVE_ROOT_FOLDER_ID: The folder under the shared drive acting as the root for campaign assets.
- MAX_UPLOAD_SIZE_MB: Maximum allowed upload size (e.g., 2048 for 2GB). Default 2048.
- ALLOWED_VIDEO_MIME_TYPES: Comma separated allow-list (e.g., video/mp4,video/quicktime,video/x-matroska).
- VIDEO_UPLOAD_CHUNK_SIZE_MB: Chunk size for resumable upload PUT (defaults to full file put when body fits memory/stream). Default 256.

Required Drive permissions
- The Service Account must have at least Content Manager access to the Shared Drive to create folders and upload files.
- The root folder ID must exist inside the specified Shared Drive.

Setup steps (Drive)
1. Create a Shared Drive and note its ID.
2. Create a top-level folder inside the Shared Drive to act as the root for campaign assets. Note its folder ID.
3. Share the Shared Drive with your Service Account email as Content Manager.
4. Put the service account JSON into the `GOOGLE_SERVICE_ACCOUNT_JSON` env var.

Security and RBAC
- This sample uses a simple role check via the `x-user-role` header. Replace `requireRole()` and `getUserFromRequest()` with your app’s auth and RBAC logic.
- Upload routes require role: `influencer` or `admin`.
- Streaming route requires `admin`.

Persistence model
- A local JSON file `data/db.json` is used to persist `VideoSubmission` documents for demo purposes.
- Replace with your real database and persist Google Drive file IDs in your `VideoSubmission` entity.

Integration tests/mocks
- See `tests/` for mock-based coverage of the main helpers without external dependencies.

Endpoints overview (reference)
- POST /api/upload/session
  - Body: { campaignId, influencerId, filename, mimeType, size }
  - Returns: { submissionId, sessionUri }
- POST /api/upload/{submissionId}
  - Body: binary stream of the file
  - Query: uploadUrl (optional) if the client stores the session URI; otherwise the server loads it from storage.
  - Returns: { status: 'uploaded', driveFileId }
- GET /api/video/{submissionId}/stream
  - Streams video bytes to admins.

Notes
- The code uses the raw Google REST API with JWT auth; no `googleapis` dependency required.
- To use with Next.js, adapt the `req/res` wrappers to Web Request/Response objects as needed.
