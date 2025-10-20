document.addEventListener('DOMContentLoaded', () => {
  const startBtn = document.querySelector('#start-upload');
  if (startBtn) {
    startBtn.addEventListener('click', async () => {
      const fileInput = document.querySelector('#file-input');
      const durationInput = document.querySelector('#duration-input');
      const file = fileInput.files[0];
      if (!file) return;
      document.querySelector('#upload-filename').textContent = file.name;
      document.querySelector('#upload-status').classList.remove('hidden');

      // Initiate upload session and create submission metadata
      const res = await fetch('/api/uploads/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scriptId: window.UPLOAD_SCRIPT_ID,
          filename: file.name,
          size: file.size,
          mimeType: file.type,
          durationSeconds: durationInput.value || undefined,
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(()=>({error:'Upload failed'}));
        alert(data.error || 'Failed to initiate upload');
        return;
      }
      const { sessionId, submissionId } = await res.json();

      // Simulate resumable chunk upload
      const chunkSize = Math.max(256 * 1024, Math.floor(file.size / 20));
      let uploaded = 0;
      const progressEl = document.querySelector('#upload-progress');
      const progressText = document.querySelector('#upload-progress-text');

      while (uploaded < file.size) {
        const remaining = file.size - uploaded;
        const send = Math.min(chunkSize, remaining);
        const r = await fetch('/api/uploads/chunk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, bytes: send })
        });
        if (!r.ok) { alert('Chunk upload failed'); return; }
        uploaded += send;
        const pct = Math.round((uploaded / file.size) * 100);
        progressEl.value = pct;
        progressText.textContent = pct + '%';
        // Small delay to show progress
        await new Promise(res => setTimeout(res, 50));
      }

      alert('Upload complete!');
      // redirect back to script page
      window.location.href = '/influencer/scripts/' + window.UPLOAD_SCRIPT_ID;
    });
  }
});
