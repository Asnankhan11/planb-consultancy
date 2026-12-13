/* Public Certificate Verification page (/verify-certificate). */
'use strict';

module.exports = function academyCertificatePage() {
  return {
    title: 'Verify Interview Academy Certificate | Plan B Careers',
    description: 'Verify an official Plan B Careers Interview Academy course completion certificate using its unique Certificate ID.',
    path: '/verify-certificate',
    noindex: true,
    scripts: ['/js/academy-data.js', '/js/academy-certificate.js'],
    body: `
    <section class="academy-dash-hero">
      <div class="page-shell academy-dash-header">
        <div>
          <p class="academy-eyebrow">PLAN B CAREERS · OFFICIAL VERIFICATION</p>
          <h1>Verify Interview Academy Certificate</h1>
          <p class="lead">Enter a unique Plan B Careers Certificate ID to confirm recipient name, course title, completion date, and assessment score directly from server records.</p>
        </div>
        <div class="academy-dash-top-actions">
          <a class="button academy-btn-gold" href="/interview-preparation">Interview Academy</a>
          <a class="button button-outline" href="/dashboard/interview-academy">Candidate Dashboard</a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="page-shell">
        <div class="surface-card academy-cert-lookup">
          <h2>Certificate ID Lookup</h2>
          <form id="certLookupForm" class="academy-cert-form mt-3">
            <div class="field">
              <label for="certIdInput">Certificate ID *</label>
              <input id="certIdInput" name="certificateId" type="text" required maxlength="64" placeholder="e.g. PBC-2026-A1B2C3D4" autocomplete="off">
            </div>
            <button type="submit" class="button academy-btn-navy">Verify Certificate</button>
          </form>
          <p id="certStatusMessage" class="notice mt-3" role="status" aria-live="polite" hidden></p>
        </div>

        <article id="certificateRenderCard" class="academy-certificate-sheet mt-6" hidden aria-label="Verified Plan B Careers Certificate">
          <div class="academy-cert-border">
            <header class="academy-cert-head">
              <div class="academy-cert-brand">
                <img src="/images/optimized/planb-logo.webp" width="52" height="52" alt="Plan B Careers logo">
                <div>
                  <strong>PLAN B CAREERS</strong>
                  <span>Interview Academy · Official Record</span>
                </div>
              </div>
              <span id="certSealBadge" class="academy-badge-live">Verified Official Record</span>
            </header>

            <div class="academy-cert-body">
              <p class="academy-cert-label">CERTIFICATE OF COURSE COMPLETION</p>
              <h2 id="certCandidateName">Candidate Name</h2>
              <p class="academy-cert-copy">has completed all mandatory modules and passed the structured assessment for</p>
              <h3 id="certCourseTitle" class="academy-cert-course">Course Title</h3>

              <dl class="academy-cert-meta">
                <div><dt>Certificate ID</dt><dd><code id="certIdDisplay">PBC-</code></dd></div>
                <div><dt>Completion Date</dt><dd id="certDateDisplay">-</dd></div>
                <div><dt>Assessment Result</dt><dd id="certScoreDisplay">-</dd></div>
                <div><dt>Passing Requirement</dt><dd id="certPassDisplay">-</dd></div>
              </dl>

              <p class="small-note academy-cert-url">Public Verification URL: <a id="certVerifyLink" href="/verify-certificate">https://planbcareers.in/verify-certificate</a></p>
            </div>

            <footer class="academy-cert-foot">
              <div>
                <strong>Plan B Careers — Akola, Maharashtra</strong>
                <span>Career Counselling, Recruitment &amp; Interview Preparation</span>
              </div>
              <button type="button" id="printCertificateBtn" class="button button-outline no-print">Print Certificate</button>
            </footer>
          </div>
        </article>
      </div>
    </section>
    `
  };
};
