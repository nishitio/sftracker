const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const { v4: uuidv4 } = require('uuid');

const db = require('./src/db');
const { ensureSeedData, Scripts, VideoSubmissions, UploadSessions, Audit } = require('./src/models');
const notifications = require('./src/hooks/notifications');
const scheduler = require('./src/hooks/scheduler');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

// Simple auth stub: use ?as=userId or /as/:userId to switch users; default influencer1
app.use((req, res, next) => {
  let currentUserId = req.cookies['uid'];
  if (req.query.as) {
    currentUserId = req.query.as;
    res.cookie('uid', currentUserId, { httpOnly: false });
  }
  if (!currentUserId) {
    currentUserId = 'influencer1';
    res.cookie('uid', currentUserId, { httpOnly: false });
  }
  const user = db.getUserById(currentUserId);
  res.locals.currentUser = user || { id: currentUserId, name: currentUserId, role: 'influencer' };
  next();
});

app.get('/', (req, res) => {
  if (res.locals.currentUser.role === 'admin') return res.redirect('/admin');
  return res.redirect('/influencer');
});

app.get('/as/:userId', (req, res) => {
  res.cookie('uid', req.params.userId, { httpOnly: false });
  res.redirect('back');
});

// Influencer routes
app.get('/influencer', (req, res) => {
  const user = res.locals.currentUser;
  const scripts = Scripts.listByInfluencer(user.id);
  const submissions = VideoSubmissions.listByInfluencer(user.id);
  res.render('influencer/home', { user, scripts, submissions });
});

app.get('/influencer/scripts/new', (req, res) => {
  res.render('influencer/new-script');
});

app.post('/influencer/scripts', (req, res) => {
  const user = res.locals.currentUser;
  const { title, content } = req.body;
  const script = Scripts.create({ influencerId: user.id, title, content });
  Audit.log('script_created', { actorId: user.id, scriptId: script.id });
  res.redirect(`/influencer/scripts/${script.id}`);
});

app.get('/influencer/scripts/:id', (req, res) => {
  const user = res.locals.currentUser;
  const script = Scripts.getById(req.params.id);
  if (!script || script.influencerId !== user.id) return res.status(404).send('Not found');
  const submissions = VideoSubmissions.listByScript(script.id);
  res.render('influencer/script-detail', { script, submissions });
});

app.get('/influencer/scripts/:id/upload', (req, res) => {
  const user = res.locals.currentUser;
  const script = Scripts.getById(req.params.id);
  if (!script || script.influencerId !== user.id) return res.status(404).send('Not found');
  const canUpload = script.status === 'approved';
  res.render('influencer/upload', { script, canUpload });
});

// Admin routes
app.get('/admin', (req, res) => {
  const pending = VideoSubmissions.listByStatus('submitted');
  const changesRequested = VideoSubmissions.listByStatus('changes_requested');
  const approved = VideoSubmissions.listByStatus('approved');
  const rejected = VideoSubmissions.listByStatus('rejected');
  res.render('admin/home', { pending, changesRequested, approved, rejected });
});

app.get('/admin/scripts', (req, res) => {
  const allScripts = db.getDB().scripts;
  res.render('admin/scripts', { scripts: allScripts });
});

app.post('/admin/scripts/:id/status', (req, res) => {
  const user = res.locals.currentUser;
  const script = Scripts.getById(req.params.id);
  if (!script) return res.status(404).send('Not found');
  const { status } = req.body;
  const old = script.status;
  Scripts.setStatus(script.id, status);
  Audit.log('script_status_change', { actorId: user.id, scriptId: script.id, from: old, to: status });
  res.redirect('/admin/scripts');
});

app.get('/admin/submissions/:id', (req, res) => {
  const sub = VideoSubmissions.getById(req.params.id);
  if (!sub) return res.status(404).send('Not found');
  const script = Scripts.getById(sub.scriptId);
  res.render('admin/submission-detail', { submission: sub, script });
});

app.post('/admin/submissions/:id/comment', (req, res) => {
  const user = res.locals.currentUser;
  const sub = VideoSubmissions.getById(req.params.id);
  if (!sub) return res.status(404).send('Not found');
  const comment = VideoSubmissions.addComment(sub.id, { authorId: user.id, body: req.body.body });
  Audit.log('video_comment', { actorId: user.id, submissionId: sub.id, commentId: comment.id });
  notifications.notifyOnVideoComment(sub, comment);
  res.redirect(`/admin/submissions/${sub.id}`);
});

app.post('/admin/submissions/:id/status', (req, res) => {
  const user = res.locals.currentUser;
  const sub = VideoSubmissions.getById(req.params.id);
  if (!sub) return res.status(404).send('Not found');
  const { status } = req.body;
  const oldStatus = sub.status;
  VideoSubmissions.setStatus(sub.id, status, user.id);
  Audit.log('video_status_change', { actorId: user.id, submissionId: sub.id, from: oldStatus, to: status });
  notifications.notifyOnVideoStatusChanged(sub, oldStatus, status);
  if (status === 'approved') {
    scheduler.schedulePost(sub);
  }
  res.redirect(`/admin/submissions/${sub.id}`);
});

// API: Upload simulation
app.post('/api/uploads/initiate', (req, res) => {
  const user = res.locals.currentUser;
  const { scriptId, filename, size, mimeType, durationSeconds } = req.body;
  const script = Scripts.getById(scriptId);
  if (!script || script.influencerId !== user.id) return res.status(400).json({ error: 'Invalid script' });
  if (script.status !== 'approved') return res.status(403).json({ error: 'Upload blocked until script is approved.' });

  const session = UploadSessions.create({ influencerId: user.id, scriptId, totalBytes: Number(size) || 0 });
  const submission = VideoSubmissions.create({
    influencerId: user.id,
    scriptId,
    filename,
    mimeType,
    size: Number(size) || 0,
    durationSeconds: Number(durationSeconds) || null,
    upload: { sessionId: session.id, bytesUploaded: 0, totalBytes: Number(size) || 0, progress: 0 },
  });
  Audit.log('video_submission_created', { actorId: user.id, submissionId: submission.id, scriptId });
  notifications.notifyOnVideoSubmissionCreated(submission);
  res.json({ sessionId: session.id, submissionId: submission.id });
});

app.post('/api/uploads/chunk', (req, res) => {
  const { sessionId, bytes } = req.body;
  const session = UploadSessions.getById(sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  const n = Number(bytes) || 0;
  UploadSessions.addBytes(session.id, n);
  const submission = VideoSubmissions.getByUploadSession(session.id);
  if (submission) {
    const total = submission.upload.totalBytes || 0;
    const uploaded = Math.min((submission.upload.bytesUploaded || 0) + n, total);
    submission.upload.bytesUploaded = uploaded;
    submission.upload.progress = total ? Math.round((uploaded / total) * 100) : 100;
    submission.updatedAt = new Date().toISOString();
    db.save();
  }
  if (session.bytesUploaded >= session.totalBytes) {
    UploadSessions.complete(session.id);
  }
  res.json({ ok: true, session });
});

app.get('/api/uploads/status/:sessionId', (req, res) => {
  const session = UploadSessions.getById(req.params.sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  res.json(session);
});

// Seed data and start
ensureSeedData();
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
