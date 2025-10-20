function notifySubmissionUploaded(submission) {
  // TODO: Integrate with your notification system (webhooks, queues, emails, etc.)
  // This is a stub to indicate where completion events should be triggered.
  // Example: publish to a message bus for script approval workflow.
  if (process.env.NODE_ENV !== 'test') {
    // eslint-disable-next-line no-console
    console.log('[event] submission.uploaded', {
      id: submission.id,
      driveFileId: submission.driveFileId,
      campaignId: submission.campaignId,
      influencerId: submission.influencerId,
    });
  }
}

module.exports = {
  notifySubmissionUploaded,
};
