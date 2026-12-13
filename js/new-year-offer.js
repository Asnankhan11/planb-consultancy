/* Interactive controller for New Year Career Launch Offer 2027 funnel. */
(() => {
  'use strict';

  const form = document.getElementById('offerRegistrationForm');
  if (!form) return;

  let currentStep = 1;
  let activePricing = {
    code: 'NEWYEAR2027',
    regularPrice: 10000,
    discountAmount: 3001,
    finalPrice: 6999,
    initialPayment: 3000,
    remainingBalance: 3999
  };
  let activeRegistration = null;
  let formStartedTracked = false;

  function trackEvent(name, params = {}) {
    try {
      if (typeof window.gtag === 'function') window.gtag('event', name, params);
    } catch {}
  }

  trackEvent('offer_page_view', { campaign: 'new_year_2027' });

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function formatInr(n) {
    return '₹' + Number(n || 0).toLocaleString('en-IN');
  }

  function syncPricingUi() {
    const f = activePricing;
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('displayOfferPrice', formatInr(f.finalPrice));
    set('displayPriceBreakdown', `Regular Price ${formatInr(f.regularPrice)} − Discount ${formatInr(f.discountAmount)} = Final Offer Price ${formatInr(f.finalPrice)}`);
    set('splitTotalPrice', formatInr(f.finalPrice));
    set('splitRemaining', formatInr(f.remainingBalance));
    set('step4Reg', formatInr(f.regularPrice));
    set('step4Coupon', f.code || 'None');
    set('step4Final', formatInr(f.finalPrice));
    set('step4Rem', formatInr(f.remainingBalance));
  }

  async function validateCouponOnServer(codeInput, feedbackEl) {
    const code = String(codeInput || '').trim().toUpperCase();
    if (!code) {
      activePricing = { code: '', regularPrice: 10000, discountAmount: 0, finalPrice: 10000, initialPayment: 3000, remainingBalance: 7000 };
      syncPricingUi();
      if (feedbackEl) feedbackEl.textContent = 'No coupon applied. Standard package price ₹10,000.';
      return true;
    }
    try {
      const res = await fetch('/api/offer-2027/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ code })
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.valid) {
        if (feedbackEl) {
          feedbackEl.textContent = body.error || 'Invalid or expired coupon code.';
          feedbackEl.style.color = '#791C1C';
        }
        return false;
      }
      activePricing = body;
      const pIn = document.getElementById('pricingCouponInput');
      const rIn = document.getElementById('regCouponInput');
      if (pIn) pIn.value = body.code;
      if (rIn) rIn.value = body.code;
      syncPricingUi();
      if (feedbackEl) {
        feedbackEl.textContent = `Coupon ${body.code} applied! You save ${formatInr(body.discountAmount)}.`;
        feedbackEl.style.color = '#164428';
      }
      trackEvent('offer_coupon_apply', { coupon: body.code });
      return true;
    } catch {
      if (feedbackEl) feedbackEl.textContent = 'Unable to validate coupon right now.';
      return false;
    }
  }

  document.getElementById('applyCouponBtn')?.addEventListener('click', () => {
    validateCouponOnServer(document.getElementById('pricingCouponInput')?.value, document.getElementById('couponFeedback'));
  });
  document.getElementById('step4ApplyCouponBtn')?.addEventListener('click', () => {
    validateCouponOnServer(document.getElementById('regCouponInput')?.value, document.getElementById('step4CouponMsg'));
  });

  function showStep(stepNum) {
    currentStep = stepNum;
    form.querySelectorAll('.ny-form-step').forEach(el => {
      el.hidden = Number(el.dataset.step) !== stepNum;
    });
    document.querySelectorAll('[data-step-tab]').forEach(btn => {
      btn.classList.toggle('is-active', Number(btn.dataset.stepTab) === stepNum);
    });
    const lbl = document.getElementById('stepCounterLabel');
    if (lbl) lbl.textContent = `Step ${stepNum} of 4`;
  }

  function validateStepFields(stepNum) {
    const panel = form.querySelector(`.ny-form-step[data-step="${stepNum}"]`);
    if (!panel) return true;
    for (const field of panel.querySelectorAll('input, select, textarea')) {
      if (!field.checkValidity()) {
        field.reportValidity();
        return false;
      }
    }
    return true;
  }

  form.addEventListener('input', () => {
    if (!formStartedTracked) {
      formStartedTracked = true;
      trackEvent('offer_form_start', { campaign: 'new_year_2027' });
    }
  });

  form.addEventListener('click', event => {
    const nextBtn = event.target.closest('[data-next-step]');
    if (nextBtn) {
      const target = Number(nextBtn.dataset.nextStep);
      if (validateStepFields(currentStep)) showStep(target);
      return;
    }
    const prevBtn = event.target.closest('[data-prev-step]');
    if (prevBtn) showStep(Number(prevBtn.dataset.prevStep));
  });

  document.querySelectorAll('[data-step-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = Number(tab.dataset.stepTab);
      if (target < currentStep || validateStepFields(currentStep)) showStep(target);
    });
  });

  function renderPaymentSummary(reg, whatsappUrl) {
    const view = document.getElementById('offerPaymentView');
    const details = document.getElementById('paymentSummaryDetails');
    const waBtn = document.getElementById('paymentWhatsAppBtn');
    if (!view || !details) return;
    form.hidden = true;
    view.hidden = false;
    details.innerHTML = `
      <div><dt>Registration ID</dt><dd><code>${esc(reg.registration_id)}</code></dd></div>
      <div><dt>Candidate Name</dt><dd>${esc(reg.full_name)}</dd></div>
      <div><dt>Mobile Number</dt><dd>${esc(reg.mobile)}</dd></div>
      <div><dt>Package</dt><dd>${esc(reg.package_name)}</dd></div>
      <div><dt>Regular Price</dt><dd>${formatInr(reg.regular_price)}</dd></div>
      <div><dt>Discount (${esc(reg.coupon_code || 'None')})</dt><dd>− ${formatInr(reg.discount_amount)}</dd></div>
      <div><dt>Final Offer Price</dt><dd><strong>${formatInr(reg.final_price)}</strong></dd></div>
      <div><dt>Pay Now (Initial)</dt><dd><strong>${formatInr(reg.initial_payment_due)}</strong></dd></div>
      <div><dt>Remaining Balance</dt><dd>${formatInr(reg.remaining_balance)}</dd></div>
    `;
    if (waBtn && whatsappUrl) waBtn.href = whatsappUrl;
  }

  function renderSuccessView(reg, whatsappUrl) {
    const payView = document.getElementById('offerPaymentView');
    const succView = document.getElementById('offerSuccessView');
    const details = document.getElementById('successDetailsList');
    const waBtn = document.getElementById('successWhatsAppBtn');
    if (payView) payView.hidden = true;
    if (!succView || !details) return;
    succView.hidden = false;
    details.innerHTML = `
      <div><dt>Candidate Name</dt><dd>${esc(reg.full_name)}</dd></div>
      <div><dt>Registration ID</dt><dd><code>${esc(reg.registration_id)}</code></dd></div>
      <div><dt>Package</dt><dd>New Year Career Launch 2027</dd></div>
      <div><dt>Total Package</dt><dd>${formatInr(reg.final_price)}</dd></div>
      <div><dt>Paid</dt><dd>${formatInr(reg.paid_amount)}</dd></div>
      <div><dt>Remaining</dt><dd>${formatInr(reg.remaining_balance)}</dd></div>
      <div><dt>Coupon</dt><dd>${esc(reg.coupon_code || 'None')}</dd></div>
      <div><dt>Payment Status</dt><dd><strong>${esc(reg.payment_status)}</strong></dd></div>
    `;
    if (waBtn && whatsappUrl) {
      waBtn.href = whatsappUrl;
      waBtn.addEventListener('click', () => trackEvent('offer_whatsapp_click', { registration_id: reg.registration_id }));
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!validateStepFields(4)) return;
    const errEl = document.getElementById('regErrorNotice');
    const btn = document.getElementById('submitRegBtn');
    if (errEl) errEl.hidden = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Creating Registration…'; }

    const fd = new FormData(form);
    const payload = Object.fromEntries(fd.entries());
    payload.consent_terms = Boolean(document.getElementById('regConsentTerms')?.checked);
    payload.consent_payment_schedule = Boolean(document.getElementById('regConsentPayment')?.checked);
    payload.consent_refund_policy = Boolean(document.getElementById('regConsentRefund')?.checked);
    payload.consent_disclaimer = Boolean(document.getElementById('regConsentDisclaimer')?.checked);
    if (!payload.consent_terms || !payload.consent_payment_schedule || !payload.consent_refund_policy || !payload.consent_disclaimer) {
      if (errEl) {
        errEl.textContent = 'Please accept all 4 mandatory agreement, payment schedule, refund policy, and disclaimer checkboxes.';
        errEl.hidden = false;
      }
      if (btn) { btn.disabled = false; btn.textContent = 'Continue to Payment Summary (₹3,000)'; }
      return;
    }

    try {
      const res = await fetch('/api/offer-2027/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.success) {
        if (errEl) { errEl.textContent = body.error || 'Could not save registration.'; errEl.hidden = false; }
        if (btn) { btn.disabled = false; btn.textContent = 'Continue to Payment Summary (₹3,000)'; }
        return;
      }
      activeRegistration = body.registration;
      trackEvent('offer_registration_complete', { registration_id: activeRegistration.registration_id });
      renderPaymentSummary(activeRegistration, body.whatsappUrl);
    } catch {
      if (errEl) { errEl.textContent = 'Network error. Please try again.'; errEl.hidden = false; }
      if (btn) { btn.disabled = false; btn.textContent = 'Continue to Payment Summary (₹3,000)'; }
    }
  });

  document.getElementById('proceedPayBtn')?.addEventListener('click', async () => {
    if (!activeRegistration) return;
    const notice = document.getElementById('paymentGatewayNotice');
    const btn = document.getElementById('proceedPayBtn');
    if (btn) btn.disabled = true;
    try {
      const res = await fetch('/api/offer-2027/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ registration_id: activeRegistration.registration_id, amount: 3000 })
      });
      const body = await res.json().catch(() => ({}));
      trackEvent('offer_payment_initiated', { registration_id: activeRegistration.registration_id, gateway_configured: Boolean(body.gatewayConfigured) });
      if (!body.gatewayConfigured) {
        if (notice) {
          notice.hidden = false;
          notice.className = 'notice mt-3';
          notice.textContent = `${body.message} (Reference: ${body.receiptId || ''})`;
        }
        if (btn) btn.disabled = false;
        return;
      }
      if (typeof window.Razorpay === 'function') {
        const rzp = new window.Razorpay({
          key: body.keyId,
          amount: Math.round(Number(body.amount) * 100),
          currency: body.currency || 'INR',
          name: 'Plan B Careers',
          description: 'New Year Career Launch 2027 - Initial Payment',
          order_id: body.orderId,
          handler: async response => {
            const vRes = await fetch('/api/offer-2027/payments/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ registration_id: activeRegistration.registration_id, ...response })
            });
            const vBody = await vRes.json().catch(() => ({}));
            if (vRes.ok && vBody.success) {
              trackEvent('offer_payment_verified', { registration_id: activeRegistration.registration_id });
              renderSuccessView(vBody.registration, vBody.whatsappUrl);
            } else if (notice) {
              notice.hidden = false;
              notice.className = 'notice notice-error mt-3';
              notice.textContent = vBody.error || 'Payment verification failed.';
            }
          }
        });
        rzp.open();
      } else if (notice) {
        notice.hidden = false;
        notice.textContent = 'Payment order created (' + body.orderId + '). Checkout script not loaded.';
      }
    } catch {
      if (notice) { notice.hidden = false; notice.className = 'notice notice-error mt-3'; notice.textContent = 'Unable to initiate payment.'; }
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  syncPricingUi();
})();
