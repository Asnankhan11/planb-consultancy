module.exports = function renderGujaratHiringPage() {
  const title = 'Gujarat Urgent Hiring 2026 | Free Job Placement | Plan B Careers';
  const description = 'Apply for Dairy Helper, Hotel Room Attendant, Housekeeping, Hospital and Security Guard jobs in Gujarat through Plan B Careers. No registration fee and no placement charges.';

  return {
    title,
    description,
    path: '/jobs/gujarat-urgent-hiring',
    navCurrent: '/jobs',
    extraHead: `<style>
    .gj-hero { background: linear-gradient(135deg, #10233F 0%, #1B3A7D 100%); color: #fff; padding: 3.5rem 0 3rem; }
    .gj-badges { display: flex; flex-wrap: wrap; gap: 0.65rem; margin: 1.1rem 0 1.4rem; }
    .gj-badge { background: #F5B900; color: #10233F; font-weight: 800; font-size: 0.82rem; padding: 0.42rem 0.9rem; border-radius: 999px; letter-spacing: 0.04em; }
    .gj-orange { color: #EA580C; font-weight: 800; }
    .gj-grid { display: grid; gap: 1.5rem; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
    .gj-card { background: #fff; border: 1px solid #d9e1ec; border-top: 4px solid #F5B900; border-radius: 14px; padding: 1.5rem; box-shadow: 0 8px 24px rgba(16,35,63,0.06); }
    .gj-role { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 1rem; margin-top: 1rem; }
    .gj-salary { display: inline-block; background: #FFF8E1; color: #92400E; border: 1px solid #F5B900; font-weight: 800; padding: 0.28rem 0.7rem; border-radius: 8px; margin: 0.35rem 0; }
    .gj-free-banner { background: #10233F; color: #fff; border: 2px solid #F5B900; border-radius: 14px; padding: 1.75rem; text-align: center; }
    .gj-contact-grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); margin: 1.5rem 0; }
    .gj-phone-card { background: #fff; border: 1px solid #d9e1ec; border-radius: 12px; padding: 1.1rem; text-align: center; }
    .gj-float-wa { position: fixed; right: 18px; bottom: 76px; z-index: 60; background: #16A34A; color: #fff; font-weight: 700; padding: 0.75rem 1.1rem; border-radius: 999px; box-shadow: 0 10px 24px rgba(0,0,0,0.22); text-decoration: none; }
    .gj-mobile-bar { display: none; }
    @media (max-width: 768px) {
      .gj-mobile-bar { display: flex; position: fixed; left: 0; right: 0; bottom: 0; z-index: 70; background: #10233F; padding: 0.65rem 1rem; gap: 0.65rem; border-top: 2px solid #F5B900; }
      .gj-mobile-bar a { flex: 1; text-align: center; }
      .gj-float-wa { bottom: 72px; }
    }
  </style>`,
    scripts: ['/js/gujarat-hiring.js'],
    body: `
    <section class="gj-hero">
      <div class="page-shell">
        <p class="small-note" style="color:#F5B900;font-weight:700;letter-spacing:0.06em;">PLAN B CAREERS · JOB PLACEMENT | CAREER GUIDANCE | TRAINING &amp; INTERVIEW GROOMING</p>
        <h1 style="color:#fff;margin-top:0.5rem;">विभिन्न प्रतिष्ठित कंपनियों में तत्काल भर्ती!</h1>
        <p style="font-size:1.35rem;font-weight:800;color:#F5B900;margin:0.35rem 0 0;">URGENT HIRING – GUJARAT</p>
        <div class="gj-badges">
          <span class="gj-badge">FREE OF HIRING</span>
          <span class="gj-badge">NO REGISTRATION FEE</span>
          <span class="gj-badge">NO PLACEMENT CHARGES</span>
        </div>
        <p style="max-width:720px;color:#e2e8f0;font-size:1.05rem;">Apply for verified job opportunities in Dairy, Hotels, Hospitals and Security Services across Gujarat.</p>
        <div class="actions mt-4">
          <a href="#gujarat-apply" class="button" style="background:#F5B900;color:#10233F;font-weight:800;">Apply Now</a>
          <a href="https://wa.me/919420512501?text=${encodeURIComponent('Hello Plan B Careers, I want to apply for Gujarat Urgent Hiring 2026.')}" target="_blank" rel="noopener noreferrer" class="button button-outline" style="border-color:#F5B900;color:#fff;">WhatsApp Enquiry</a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="page-shell">
        <div class="section-heading">
          <h2>Four Active Job Openings in Gujarat</h2>
          <p>Review the role details, salary, duty hours, and benefits below before applying.</p>
        </div>
        <div class="gj-grid">
          <article class="gj-card">
            <span class="badge badge-gold">JOB 1 · Mehsana Highway, Gujarat</span>
            <h3 class="gj-orange mt-2">Dairy Unit, Mehsana Highway, Gujarat</h3>
            <div class="gj-role">
              <h4>Helper (Male Only)</h4>
              <p class="gj-salary">₹730 Per Day (Approx. ₹21,900 – ₹22,500 / month)</p>
              <ul class="bullet-list">
                <li><strong>Vacancies:</strong> 20</li>
                <li><strong>Duty:</strong> 12 Hours (Rotational Shift)</li>
                <li><strong>Benefits:</strong> Meals, tea and accommodation in dormitory.</li>
                <li><strong>Note:</strong> Compliance process may be required after 3–4 months.</li>
              </ul>
            </div>
          </article>

          <article class="gj-card">
            <span class="badge badge-gold">JOB 2 · Gandhinagar, Gujarat</span>
            <h3 class="gj-orange mt-2">Hotel, Gandhinagar, Gujarat</h3>
            <div class="gj-role">
              <h4>A. Room Attendant</h4>
              <p class="gj-salary">₹16,000 Per Month</p>
              <ul class="bullet-list">
                <li><strong>Vacancies:</strong> 8 · <strong>Eligibility:</strong> Male / Female · <strong>Age:</strong> 19–24 Years</li>
                <li><strong>Duty:</strong> 8–9 Hours (Rotational) · <strong>Weekly Off:</strong> 1 Day</li>
                <li><strong>Benefits:</strong> Accommodation, tea, breakfast and two meals.</li>
              </ul>
            </div>
            <div class="gj-role">
              <h4>B. Housekeeping Staff</h4>
              <p class="gj-salary">₹14,000 Per Month</p>
              <ul class="bullet-list">
                <li><strong>Vacancies:</strong> 2 · <strong>Eligibility:</strong> Male / Female</li>
                <li><strong>Duty:</strong> 8–9 Hours</li>
                <li><strong>Responsibilities:</strong> Hotel cleaning, room cleaning and public area maintenance.</li>
                <li><strong>Benefits:</strong> Meals and basic facilities.</li>
              </ul>
            </div>
          </article>

          <article class="gj-card">
            <span class="badge badge-gold">JOB 3 · Gandhinagar, Gujarat</span>
            <h3 class="gj-orange mt-2">Hospital, Gandhinagar, Gujarat</h3>
            <div class="gj-role">
              <h4>A. Housekeeping Supervisor</h4>
              <p class="gj-salary">₹18,000 Per Month</p>
              <ul class="bullet-list">
                <li><strong>Vacancies:</strong> 1 · <strong>Duty:</strong> 12 Hours</li>
              </ul>
            </div>
            <div class="gj-role">
              <h4>B. Janitor / Housekeeping Staff</h4>
              <p class="gj-salary">₹12,000 Per Month</p>
              <ul class="bullet-list">
                <li><strong>Eligibility:</strong> Male / Female · <strong>Duty:</strong> 12 Hours</li>
                <li><strong>Benefits:</strong> Uniform, meals and other applicable benefits.</li>
              </ul>
            </div>
          </article>

          <article class="gj-card">
            <span class="badge badge-gold">JOB 4 · Dudheswar, Ahmedabad</span>
            <h3 class="gj-orange mt-2">Security Services, Dudheswar, Ahmedabad</h3>
            <div class="gj-role">
              <h4>A. Security Supervisor</h4>
              <p class="gj-salary">₹17,000 Per Month</p>
              <p class="small-note">Vacancies: 1 · Duty: 12 Hours</p>
            </div>
            <div class="gj-role">
              <h4>B. Male Security Guard (Day Shift)</h4>
              <p class="gj-salary">₹15,500 Per Month</p>
              <p class="small-note">Vacancies: 1 · Shift: Day Shift</p>
            </div>
            <div class="gj-role">
              <h4>C. Female Security Guard (Day Shift)</h4>
              <p class="gj-salary">₹15,500 Per Month</p>
              <p class="small-note">Vacancies: 1 · Shift: Day Shift</p>
            </div>
            <div class="gj-role">
              <h4>D. Female Security Guard (Night Shift)</h4>
              <p class="gj-salary">₹15,500 Per Month</p>
              <p class="small-note">Vacancies: 1 · Shift: Night Shift</p>
            </div>
            <ul class="bullet-list mt-3">
              <li><strong>Responsibilities:</strong> Premises security, entry and exit monitoring, visitor register maintenance.</li>
              <li><strong>Benefits:</strong> PF and ESI as per applicable rules, uniform, basic training, and other applicable benefits.</li>
            </ul>
          </article>
        </div>
      </div>
    </section>

    <section class="section section-muted">
      <div class="page-shell">
        <div class="section-heading">
          <h2>SPECIAL FACILITIES FOR CANDIDATES</h2>
        </div>
        <div class="gj-grid">
          <div class="surface-card">
            <h3 style="color:#10233F;">Husband &amp; Wife Both Eligible</h3>
            <p>If a husband and wife want to work together, both can apply for suitable available positions.</p>
          </div>
          <div class="surface-card">
            <h3 style="color:#10233F;">For Single Candidates</h3>
            <ul class="bullet-list">
              <li>Tiffin facility available (₹45 per tiffin).</li>
              <li>Company-provided accommodation is free.</li>
            </ul>
            <p class="small-note mt-2">Tiffin charges are applicable separately and accommodation availability should be confirmed for the selected position.</p>
          </div>
        </div>

        <div class="gj-free-banner mt-6">
          <h2 style="color:#F5B900;margin:0;">FREE OF HIRING – 100% NO PLACEMENT CHARGES</h2>
          <p style="font-size:1.08rem;margin:0.75rem 0 0;color:#fff;">किसी भी प्रकार की भर्ती प्रक्रिया के लिए Plan B Careers द्वारा उम्मीदवारों से कोई Registration Fee या Placement Charges नहीं लिए जाते।</p>
        </div>
      </div>
    </section>

    <section class="section" id="gujarat-apply">
      <div class="page-shell">
        <div class="section-heading">
          <h2>आज ही आवेदन करें!</h2>
          <p>Call our recruitment team directly or submit your online application below.</p>
        </div>
        <div class="gj-contact-grid">
          <div class="gj-phone-card">
            <p class="small-note">Helpline 1</p>
            <p style="font-size:1.25rem;font-weight:800;color:#10233F;">9112049524</p>
            <a href="tel:+919112049524" class="button button-primary mt-2">Call Now</a>
          </div>
          <div class="gj-phone-card">
            <p class="small-note">Helpline 2 (Official WhatsApp)</p>
            <p style="font-size:1.25rem;font-weight:800;color:#10233F;">9420512501</p>
            <div class="actions mt-2" style="justify-content:center;">
              <a href="tel:+919420512501" class="button button-primary">Call Now</a>
              <a href="https://wa.me/919420512501?text=${encodeURIComponent('Hello Plan B Careers, I want to apply for Gujarat Urgent Hiring.')}" target="_blank" rel="noopener noreferrer" class="button button-outline">WhatsApp</a>
            </div>
          </div>
          <div class="gj-phone-card">
            <p class="small-note">Helpline 3</p>
            <p style="font-size:1.25rem;font-weight:800;color:#10233F;">7972731811</p>
            <a href="tel:+917972731811" class="button button-primary mt-2">Call Now</a>
          </div>
        </div>

        <form id="gujaratApplyForm" class="surface-card mt-4" enctype="multipart/form-data">
          <h3>Online Application Form</h3>
          <div class="gj-grid mt-3">
            <div class="field"><label for="gjName">Full Name *</label><input id="gjName" name="full_name" type="text" required></div>
            <div class="field"><label for="gjPhone">Mobile Number *</label><input id="gjPhone" name="phone" type="tel" required placeholder="10-digit mobile number"></div>
            <div class="field"><label for="gjAge">Age *</label><input id="gjAge" name="age" type="number" min="18" max="60" required></div>
            <div class="field"><label for="gjGender">Gender *</label><select id="gjGender" name="gender" required><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select></div>
            <div class="field"><label for="gjJob">Preferred Job *</label><select id="gjJob" name="preferred_job" required><option value="">Select</option><option>Dairy Unit Helper (Mehsana Highway)</option><option>Hotel Room Attendant (Gandhinagar)</option><option>Hotel Housekeeping Staff (Gandhinagar)</option><option>Hospital Housekeeping Supervisor (Gandhinagar)</option><option>Hospital Janitor / Housekeeping Staff (Gandhinagar)</option><option>Security Supervisor (Dudheswar, Ahmedabad)</option><option>Male Security Guard - Day Shift (Ahmedabad)</option><option>Female Security Guard - Day Shift (Ahmedabad)</option><option>Female Security Guard - Night Shift (Ahmedabad)</option></select></div>
            <div class="field"><label for="gjLoc">Preferred Location *</label><select id="gjLoc" name="preferred_location" required><option value="">Select</option><option>Mehsana Highway, Gujarat</option><option>Gandhinagar, Gujarat</option><option>Dudheswar, Ahmedabad</option></select></div>
            <div class="field"><label for="gjQual">Qualification *</label><input id="gjQual" name="qualification" type="text" required placeholder="e.g. 10th / 12th / Graduate"></div>
            <div class="field"><label for="gjExp">Experience *</label><input id="gjExp" name="experience" type="text" required placeholder="e.g. Fresher / 1 Year"></div>
            <div class="field"><label for="gjCouple">Husband/Wife Applying Together? *</label><select id="gjCouple" name="couple_applying" required><option value="No">No</option><option value="Yes">Yes</option></select></div>
            <div class="field"><label for="gjCity">Current City *</label><input id="gjCity" name="city" type="text" required></div>
            <div class="field"><label for="gjResume">Resume Upload (Optional)</label><input id="gjResume" name="resume" type="file" accept=".pdf,.doc,.docx,application/pdf"></div>
          </div>
          <p id="gjFormMsg" class="notice mt-3" role="status" hidden></p>
          <div class="actions mt-4">
            <button type="submit" id="gjSubmitBtn" class="button" style="background:#F5B900;color:#10233F;font-weight:800;">Submit Application</button>
          </div>
        </form>
      </div>
    </section>
  </main>

  <a class="gj-float-wa" href="https://wa.me/919420512501?text=${encodeURIComponent('Hello Plan B Careers, I have an enquiry about Gujarat Urgent Hiring.')}" target="_blank" rel="noopener noreferrer">WhatsApp Enquiry</a>
  <div class="gj-mobile-bar">
    <a href="#gujarat-apply" class="button" style="background:#F5B900;color:#10233F;font-weight:800;">Apply Now</a>
    <a href="tel:+919420512501" class="button button-outline" style="border-color:#F5B900;color:#fff;">Call Now</a>
  </div>`
  };
};
