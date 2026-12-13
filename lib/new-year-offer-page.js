/* New Year Career Launch Offer 2027 Landing Page & 4-Step Registration Funnel (/new-year-offer). */
'use strict';

const { absolute } = require('./site-layout');

module.exports = function newYearOfferPage() {
  const schema = [
    {
      '@type': 'WebPage',
      name: 'New Year Career Launch Offer 2027 | Plan B Careers',
      url: absolute('/new-year-offer'),
      description: 'Register for Plan B Careers New Year Career Launch Offer 2027. Part-time, full-time & work-from-home career support, interview preparation, and placement alignment.'
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: absolute('/') },
        { '@type': 'ListItem', position: 2, name: 'New Year Career Launch 2027', item: absolute('/new-year-offer') }
      ]
    }
  ];

  return {
    title: 'New Year Career Launch Offer 2027 | Part-Time, Full-Time & WFH Jobs | Plan B Careers',
    description: 'Start your New Year with a new career. Apply coupon NEWYEAR2027 for ₹6,999 offer pricing (₹3,000 initial payment), interview preparation, and job alignment up to ₹20,000/month.',
    path: '/new-year-offer',
    scripts: ['/js/new-year-offer.js'],
    schema,
    body: `
    <section class="ny-hero">
      <div class="page-shell ny-hero-grid">
        <div class="ny-hero-copy">
          <div class="ny-badge-row">
            <span class="ny-eyebrow">NEW YEAR CAREER LAUNCH OFFER – 2027</span>
            <span class="ny-coupon-pill">COUPON: <strong>NEWYEAR2027</strong></span>
          </div>
          <h1>START YOUR NEW YEAR WITH A NEW CAREER!</h1>
          <p class="lead">Looking for a Part-Time or Full-Time Job? Take the next step towards your career with Plan B Careers. <em>Work From Home Jobs, Made Simple.</em></p>
          <ul class="ny-highlights">
            <li>Job opportunities up to ₹20,000/month</li>
            <li>Part-Time &amp; Full-Time Opportunities</li>
            <li>Interview Preparation &amp; Guidance</li>
            <li>Job Interview Alignment</li>
            <li>Target Joining Within 4 Weeks</li>
            <li>EMI / Partial Payment Facility</li>
          </ul>
          <div class="actions">
            <a class="button ny-btn-gold" href="#register">REGISTER NOW</a>
            <a class="button button-outline ny-btn-ghost" href="#pricing">EXPLORE OFFER</a>
          </div>
          <div class="ny-window-notice" role="note">
            <strong>SPECIAL REGISTRATION WINDOW: 6:00 PM – 12:00 AM</strong>
            <span>Register with an initial payment of ₹3,000 during the active offer window.</span>
          </div>
        </div>

        <aside class="ny-hero-card" id="pricing" aria-label="New Year Offer 2027 Pricing Card">
          <div class="ny-price-top">
            <span class="ny-eyebrow-dark">LIMITED OFFER PACKAGE</span>
            <span class="ny-save-badge">TOTAL SAVINGS: ₹3,001</span>
          </div>
          <h2>New Year Career Launch 2027</h2>
          <div class="ny-price-block">
            <div class="ny-price-reg">REGULAR PACKAGE PRICE: <del>₹10,000</del></div>
            <div class="ny-price-final" id="displayOfferPrice">₹6,999</div>
            <p class="small-note" id="displayPriceBreakdown">Regular Price ₹10,000 − Discount ₹3,001 = Final Offer Price ₹6,999</p>
          </div>

          <div class="ny-coupon-box">
            <label for="pricingCouponInput">Have a Coupon Code?</label>
            <div class="ny-coupon-row">
              <input id="pricingCouponInput" type="text" value="NEWYEAR2027" maxlength="40" placeholder="Enter coupon (e.g. NEWYEAR2027)">
              <button type="button" id="applyCouponBtn" class="button ny-btn-navy">APPLY COUPON</button>
            </div>
            <p id="couponFeedback" class="small-note" role="status" aria-live="polite"></p>
          </div>

          <div class="ny-payment-split">
            <div><span>TOTAL OFFER PACKAGE</span><strong id="splitTotalPrice">₹6,999</strong></div>
            <div><span>INITIAL REGISTRATION PAYMENT</span><strong class="ny-gold-ink">₹3,000</strong></div>
            <div><span>REMAINING BALANCE</span><strong id="splitRemaining">₹3,999</strong></div>
          </div>
          <p class="ny-split-cta-note"><strong>Pay ₹3,000 Now &amp; Start Your Registration!</strong> Remaining ₹3,999 payable according to the agreed payment schedule.</p>
          <a class="button ny-btn-gold" style="width:100%;justify-content:center" href="#register">PROCEED TO REGISTRATION</a>
        </aside>
      </div>
    </section>

    <section class="section" id="register">
      <div class="page-shell">
        <div class="section-heading">
          <div>
            <h2>Candidate Registration — 4 Simple Steps</h2>
            <p>Complete your profile, review the offer pricing, accept the service agreement, and generate your registration ID.</p>
          </div>
          <span class="ny-step-indicator" id="stepCounterLabel">Step 1 of 4</span>
        </div>

        <div class="ny-stepper" role="tablist" aria-label="Registration steps">
          <button type="button" class="ny-step-tab is-active" data-step-tab="1">1. Personal Info</button>
          <button type="button" class="ny-step-tab" data-step-tab="2">2. Education &amp; Experience</button>
          <button type="button" class="ny-step-tab" data-step-tab="3">3. Job Preferences</button>
          <button type="button" class="ny-step-tab" data-step-tab="4">4. Offer &amp; Consent</button>
        </div>

        <form id="offerRegistrationForm" class="surface-card ny-form-card" novalidate>
          <!-- Step 1 -->
          <div class="ny-form-step" data-step="1">
            <h3>Step 1 — Personal Information</h3>
            <div class="form-grid mt-3">
              <div class="field"><label for="regFullName">Full Name *</label><input id="regFullName" name="full_name" type="text" required maxlength="120" autocomplete="name" placeholder="Your full name"></div>
              <div class="field"><label for="regMobile">Mobile Number *</label><input id="regMobile" name="mobile" type="tel" required maxlength="18" autocomplete="tel" placeholder="10-digit Indian mobile"></div>
              <div class="field"><label for="regWhatsapp">WhatsApp Number *</label><input id="regWhatsapp" name="whatsapp_number" type="tel" required maxlength="18" placeholder="10-digit WhatsApp number"></div>
              <div class="field"><label for="regEmail">Email Address *</label><input id="regEmail" name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@example.com"></div>
              <div class="field"><label for="regDob">Date of Birth *</label><input id="regDob" name="dob" type="date" required></div>
              <div class="field"><label for="regGender">Gender (Optional)</label><select id="regGender" name="gender"><option value="">Prefer not to say</option><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option></select></div>
              <div class="field"><label for="regCity">Current City *</label><input id="regCity" name="city" type="text" required maxlength="80" placeholder="e.g. Akola, Pune, Mumbai"></div>
              <div class="field"><label for="regState">State *</label><input id="regState" name="state" type="text" required maxlength="80" value="Maharashtra"></div>
            </div>
            <div class="ny-step-actions">
              <button type="button" class="button ny-btn-navy" data-next-step="2">Next: Education &amp; Experience</button>
            </div>
          </div>

          <!-- Step 2 -->
          <div class="ny-form-step" data-step="2" hidden>
            <h3>Step 2 — Education &amp; Experience</h3>
            <div class="form-grid mt-3">
              <div class="field"><label for="regQual">Highest Qualification *</label><select id="regQual" name="highest_qualification" required><option value="">Select qualification</option><option value="10th Pass">10th Pass</option><option value="12th Pass">12th Pass</option><option value="Diploma / ITI">Diploma / ITI</option><option value="Graduate">Graduate</option><option value="Post Graduate">Post Graduate</option></select></div>
              <div class="field"><label for="regGradStatus">Graduation Status *</label><select id="regGradStatus" name="graduation_status" required><option value="Completed">Completed</option><option value="Pursuing">Pursuing</option><option value="Not Applicable (10th/12th)">Not Applicable (10th/12th)</option></select></div>
              <div class="field"><label for="regExpType">Fresher / Experienced *</label><select id="regExpType" name="experience_type" required><option value="Fresher">Fresher</option><option value="Experienced">Experienced</option></select></div>
              <div class="field"><label for="regTotalExp">Total Work Experience *</label><input id="regTotalExp" name="total_experience" type="text" required maxlength="60" value="0 Years" placeholder="e.g. 0 Years or 1.5 Years"></div>
              <div class="field full"><label for="regPrevCompany">Previous Company (Optional)</label><input id="regPrevCompany" name="previous_company" type="text" maxlength="120" placeholder="Leave blank if fresher"></div>
            </div>
            <div class="ny-step-actions">
              <button type="button" class="button button-outline" data-prev-step="1">Back</button>
              <button type="button" class="button ny-btn-navy" data-next-step="3">Next: Job Preferences</button>
            </div>
          </div>

          <!-- Step 3 -->
          <div class="ny-form-step" data-step="3" hidden>
            <h3>Step 3 — Job Preferences</h3>
            <div class="form-grid mt-3">
              <div class="field"><label for="regJobType">Preferred Job Type *</label><select id="regJobType" name="preferred_job_type" required><option value="Full-Time">Full-Time</option><option value="Part-Time">Part-Time</option></select></div>
              <div class="field"><label for="regWorkMode">Preferred Work Mode *</label><select id="regWorkMode" name="preferred_work_mode" required><option value="Work From Home">Work From Home</option><option value="Work From Office">Work From Office</option><option value="Both">Both</option></select></div>
              <div class="field"><label for="regSalary">Expected Salary *</label><select id="regSalary" name="expected_salary" required><option value="Below ₹10,000">Below ₹10,000</option><option value="₹10,000–₹15,000" selected>₹10,000–₹15,000</option><option value="₹15,000–₹20,000">₹15,000–₹20,000</option><option value="Negotiable">Negotiable</option></select></div>
              <div class="field"><label for="regShift">Preferred Shift *</label><select id="regShift" name="preferred_shift" required><option value="Day Shift">Day Shift</option><option value="Night Shift">Night Shift</option><option value="Rotational Shift">Rotational Shift</option><option value="Flexible">Flexible</option></select></div>
              <div class="field"><label for="regLaptop">Laptop Availability *</label><select id="regLaptop" name="laptop_available" required><option value="Yes">Yes</option><option value="No">No</option></select></div>
              <div class="field"><label for="regInternet">Internet Availability *</label><select id="regInternet" name="internet_available" required><option value="Yes">Yes</option><option value="No">No</option></select></div>
            </div>
            <div class="ny-step-actions">
              <button type="button" class="button button-outline" data-prev-step="2">Back</button>
              <button type="button" class="button ny-btn-navy" data-next-step="4">Next: Offer &amp; Payment</button>
            </div>
          </div>

          <!-- Step 4 -->
          <div class="ny-form-step" data-step="4" hidden>
            <h3>Step 4 — Offer Summary &amp; Service Agreement</h3>
            <div class="ny-summary-box mt-3">
              <div><span>Regular Price:</span><strong id="step4Reg">₹10,000</strong></div>
              <div><span>Coupon Applied:</span><strong id="step4Coupon">NEWYEAR2027</strong></div>
              <div><span>Offer Price:</span><strong id="step4Final">₹6,999</strong></div>
              <div><span>Pay Now (Initial):</span><strong class="ny-gold-ink">₹3,000</strong></div>
              <div><span>Remaining Balance:</span><strong id="step4Rem">₹3,999</strong></div>
            </div>
            <div class="field mt-3">
              <label for="regCouponInput">Coupon Code</label>
              <div class="ny-coupon-row">
                <input id="regCouponInput" name="coupon_code" type="text" value="NEWYEAR2027" maxlength="40">
                <button type="button" id="step4ApplyCouponBtn" class="button button-outline">Validate Coupon</button>
              </div>
              <p id="step4CouponMsg" class="small-note"></p>
            </div>
            <div class="ny-legal-preview mt-4" style="background:#f5f7fa;border:1px solid #d9e1ec;border-radius:10px;padding:14px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
                <strong style="color:#10233F;">Mandatory Agreement Acceptance</strong>
                <div style="display:flex;gap:12px;font-size:0.88rem;">
                  <a href="/terms-and-conditions/new-year-career-offer-2027" target="_blank" rel="noopener">Read Full Agreement &amp; Refund Policy ↗</a>
                </div>
              </div>
              <p class="small-note" style="margin:0 0 10px;">Remaining ₹3,999 is due within 7 calendar days unless an alternative schedule is approved in writing. Refund deductions: ₹1,000 in first 7 days + ₹500/subsequent completed week (from amount received).</p>
              <div class="field" style="margin-bottom:8px;">
                <label class="academy-check-label">
                  <input id="regConsentTerms" name="consent_terms" type="checkbox" required>
                  <span>I have read and agree to the Plan B Careers Terms &amp; Conditions and Service Agreement.</span>
                </label>
              </div>
              <div class="field" style="margin-bottom:8px;">
                <label class="academy-check-label">
                  <input id="regConsentPayment" name="consent_payment_schedule" type="checkbox" required>
                  <span>I understand that the total package price is ₹6,999, the initial payment is ₹3,000 and the remaining ₹3,999 must be paid within 7 calendar days unless an alternative payment schedule is approved in writing.</span>
                </label>
              </div>
              <div class="field" style="margin-bottom:8px;">
                <label class="academy-check-label">
                  <input id="regConsentRefund" name="consent_refund_policy" type="checkbox" required>
                  <span>I understand the refund policy, including the initial ₹1,000 deduction, subsequent ₹500 weekly deductions and applicable service-delivery review.</span>
                </label>
              </div>
              <div class="field">
                <label class="academy-check-label">
                  <input id="regConsentDisclaimer" name="consent_disclaimer" type="checkbox" required>
                  <span>I understand that job placement, salary and joining within 4 weeks are not guaranteed.</span>
                </label>
              </div>
            </div>
            <p id="regErrorNotice" class="notice notice-error mt-3" role="alert" hidden></p>
            <div class="ny-step-actions">
              <button type="button" class="button button-outline" data-prev-step="3">Back</button>
              <button type="submit" id="submitRegBtn" class="button ny-btn-gold">Continue to Payment Summary (₹3,000)</button>
            </div>
          </div>
        </form>

        <!-- Payment Summary View -->
        <section id="offerPaymentView" class="surface-card ny-form-card mt-6" hidden aria-label="Registration Payment Summary">
          <h2>Direct Bank Transfer Payment</h2>
          <dl class="ny-dl-grid mt-3" id="paymentSummaryDetails"></dl>
          <div id="bankInstructionsBox" class="mt-4" style="background:#f5f7fa;border:1px solid #d9e1ec;border-radius:10px;padding:16px;" hidden>
            <h3 style="margin-top:0;color:#10233F;">Official Bank Transfer Details</h3>
            <dl class="ny-dl-grid mt-2" id="bankDetailsList"></dl>
          </div>
          <form id="bankProofForm" class="mt-4" enctype="multipart/form-data">
            <div class="ny-grid-2">
              <div class="field"><label for="proofAmount">Amount Paid (₹) *</label><input id="proofAmount" name="amount" type="number" min="1" step="1" value="3000" required></div>
              <div class="field"><label for="proofType">Payment Type *</label><select id="proofType" name="payment_type"><option value="Initial">Initial Payment (₹3,000)</option><option value="Installment">Installment / Remaining Balance</option></select></div>
              <div class="field"><label for="proofUtr">UTR / Transaction Reference Number *</label><input id="proofUtr" name="utr_number" type="text" required placeholder="e.g. 432198765432"></div>
              <div class="field"><label for="proofDate">Transaction Date *</label><input id="proofDate" name="transaction_date" type="date" required></div>
            </div>
            <div class="field mt-2">
              <label for="proofFile">Payment Screenshot / Receipt (PNG, JPG, WEBP, PDF up to 5 MB)</label>
              <input id="proofFile" name="proof" type="file" accept="image/png,image/jpeg,image/webp,application/pdf">
            </div>
            <div class="actions mt-4">
              <button type="submit" id="submitProofBtn" class="button ny-btn-gold">Submit Payment Proof for Verification</button>
            </div>
          </form>
          <p id="paymentGatewayNotice" class="notice mt-3" role="status" hidden></p>
        </section>

        <!-- Success View -->
        <section id="offerSuccessView" class="surface-card ny-success-card mt-6" hidden aria-label="Registration Confirmation">
          <span class="badge badge-gold">Verified Registration</span>
          <h2 class="mt-2">CONGRATULATIONS! YOUR CAREER JOURNEY HAS STARTED.</h2>
          <dl class="ny-dl-grid mt-3" id="successDetailsList"></dl>
          <div class="mt-4">
            <h3>Next Steps</h3>
            <ol class="ny-next-steps">
              <li>Our team will review your registration.</li>
              <li>Our team will contact you for counselling.</li>
              <li>Your job preferences will be reviewed.</li>
              <li>Interview preparation and alignment will be arranged as per the agreed service scope.</li>
            </ol>
          </div>
          <div class="actions mt-4">
            <a id="successWhatsAppBtn" class="button ny-btn-gold" href="https://wa.me/919420512501" target="_blank" rel="noopener noreferrer">Send Confirmation on WhatsApp</a>
          </div>
        </section>
      </div>
    </section>

    <section class="section section-muted" id="legal-conditions">
      <div class="page-shell prose">
        <h2>Terms, Conditions &amp; Refund Policy</h2>
        <ol>
          <li>Job opportunities depend on employer requirements and candidate eligibility.</li>
          <li>Salary depends on the employer, role and final selection.</li>
          <li>Four-week joining is a target timeline and is not guaranteed.</li>
          <li>Job placement is not guaranteed.</li>
          <li>The ₹3,000 initial payment is part of the total ₹6,999 package, not an additional charge.</li>
          <li>Remaining balance is ₹3,999.</li>
          <li>EMI and partial payment conditions must be communicated clearly.</li>
          <li>Refunds, applicable deductions and cancellation terms shall be governed by the service agreement.</li>
          <li>Candidates must review and accept the agreement before payment.</li>
          <li>No false employer partnership, vacancy or selection claims should be displayed.</li>
        </ol>
        <div class="actions">
          <a href="/terms">Terms &amp; Conditions</a>
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/refund-policy">Refund &amp; Cancellation Policy</a>
          <a href="/service-fees">Service Agreement &amp; Scope</a>
        </div>
      </div>
    </section>
    `
  };
};
