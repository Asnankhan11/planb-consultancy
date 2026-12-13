/* Public certificate lookup and verification renderer (/verify-certificate). */
(() => {
  'use strict';

  const escapeHtml = window.PlanBAcademyData?.escapeHtml || (v => String(v ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;'));

  const form = document.getElementById('certLookupForm');
  const input = document.getElementById('certIdInput');
  const statusEl = document.getElementById('certStatusMessage');
  const card = document.getElementById('certificateRenderCard');

  const sealBadge = document.getElementById('certSealBadge');
  const nameEl = document.getElementById('certCandidateName');
  const courseEl = document.getElementById('certCourseTitle');
  const idEl = document.getElementById('certIdDisplay');
  const dateEl = document.getElementById('certDateDisplay');
  const scoreEl = document.getElementById('certScoreDisplay');
  const passEl = document.getElementById('certPassDisplay');
  const linkEl = document.getElementById('certVerifyLink');

  function setStatus(message, type = 'info') {
    if (!statusEl) return;
    statusEl.hidden = !message;
    statusEl.textContent = message || '';
    statusEl.className = 'notice mt-3' + (type === 'error' ? ' notice-error' : type === 'success' ? ' notice-success' : '');
  }

  function initialCertId() {
    const params = new URLSearchParams(window.location.search);
    const qId = params.get('id');
    if (qId) return qId.trim();
    const match = /^\/verify-certificate\/([A-Za-z0-9-]+)\/?$/.exec(window.location.pathname);
    return match ? match[1] : '';
  }

  async function verifyCertificate(rawId) {
    const cleanId = String(rawId || '').trim().toUpperCase();
    if (!cleanId) return;
    if (input) input.value = cleanId;
    setStatus('Checking certificate registry…', 'info');
    if (card) card.hidden = true;

    try {
      const res = await fetch(`/api/academy/certificates/${encodeURIComponent(cleanId)}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(12000)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(body.error || 'Certificate could not be verified.', 'error');
        return;
      }
      const c = body.certificate || {};
      const valid = Boolean(body.verified);
      setStatus(
        valid
          ? `Certificate ${c.certificateId} is verified and valid.`
          : `Certificate ${c.certificateId} has been revoked by Plan B Careers.`,
        valid ? 'success' : 'error'
      );
      if (sealBadge) {
        sealBadge.textContent = valid ? 'Valid Official Certificate' : 'Revoked Record';
        sealBadge.className = valid ? 'academy-badge-live' : 'badge badge-navy';
      }
      if (nameEl) nameEl.textContent = c.candidateName || '';
      if (courseEl) courseEl.textContent = c.courseTitle || '';
      if (idEl) idEl.textContent = c.certificateId || '';
      if (dateEl) dateEl.textContent = c.completionDate ? String(c.completionDate).slice(0, 10) : '';
      if (scoreEl) scoreEl.textContent = `${c.scorePercentage}% (Passed)`;
      if (passEl) passEl.textContent = `${c.passingPercentage}% Minimum`;
      if (linkEl) {
        linkEl.href = `/verify-certificate?id=${encodeURIComponent(c.certificateId || cleanId)}`;
        linkEl.textContent = c.verificationUrl || `https://planbcareers.in/verify-certificate?id=${encodeURIComponent(c.certificateId || cleanId)}`;
      }
      if (card) card.hidden = false;
    } catch {
      setStatus('Unable to reach the certificate verification API.', 'error');
    }
  }

  form?.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity() || !input) return;
    const val = input.value.trim().toUpperCase();
    const url = new URL(window.location.href);
    url.searchParams.set('id', val);
    window.history.replaceState({}, '', url.pathname + url.search);
    verifyCertificate(val);
  });

  document.getElementById('printCertificateBtn')?.addEventListener('click', () => window.print());

  const initial = initialCertId();
  if (initial) verifyCertificate(initial);
})();
