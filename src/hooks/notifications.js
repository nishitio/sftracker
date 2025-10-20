function notifyOnVideoSubmissionCreated(submission) {
  console.log('[Notify] Video submission created:', submission.id);
}

function notifyOnVideoStatusChanged(submission, from, to) {
  console.log('[Notify] Video submission status changed:', submission.id, from, '->', to);
}

function notifyOnVideoComment(submission, comment) {
  console.log('[Notify] New comment on submission:', submission.id, 'comment:', comment.id);
}

module.exports = { notifyOnVideoSubmissionCreated, notifyOnVideoStatusChanged, notifyOnVideoComment };
