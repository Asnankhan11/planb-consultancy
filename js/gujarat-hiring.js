(() => {
  const form = document.getElementById('gujaratApplyForm');
  const msg = document.getElementById('gjFormMsg');
  const btn = document.getElementById('gjSubmitBtn');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (msg) msg.hidden = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Submitting...'; }

    try {
      const fd = new FormData(form);
      const jobTitle = fd.get('preferred_job') || 'Gujarat Urgent Hiring';
      const loc = fd.get('preferred_location') || 'Gujarat';
      const age = fd.get('age') || '';
      const gender = fd.get('gender') || '';
      const couple = fd.get('couple_applying') || 'No';
      const exp = fd.get('experience') || '';
      const qual = fd.get('qualification') || '';

      fd.set('job_title', `Gujarat Urgent Hiring - ${jobTitle}`);
      fd.set('message', `Preferred Location: ${loc} | Age: ${age} | Gender: ${gender} | Qualification: ${qual} | Experience: ${exp} | Husband/Wife Together: ${couple}`);
      fd.set('source_page', '/jobs/gujarat-urgent-hiring');

      const res = await fetch('/api/applications', { method: 'POST', body: fd });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (msg) {
          msg.hidden = false;
          msg.className = 'notice notice-error mt-3';
          msg.textContent = body.error || 'Could not submit application. Please check your details.';
        }
        return;
      }
      if (msg) {
        msg.hidden = false;
        msg.className = 'notice mt-3';
        msg.textContent = `Application submitted successfully! Reference ID: ${body.applicationId || body.id || 'Saved'}. Our team will contact you shortly.`;
      }
      form.reset();
    } catch {
      if (msg) {
        msg.hidden = false;
        msg.className = 'notice notice-error mt-3';
        msg.textContent = 'Network error. Please call 9420512501 or try again.';
      }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Submit Application'; }
    }
  });
})();
