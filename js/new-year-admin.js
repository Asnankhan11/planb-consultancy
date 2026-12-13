/* Protected Admin CRM controller for New Year Career Launch 2027. */
(() => {
  'use strict';

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const loginPanel = document.getElementById('loginPanel');
  const workspace = document.getElementById('workspace');
  const logoutBtn = document.getElementById('logoutBtn');
  const statusEl = document.getElementById('statusMessage');

  let regsCache = [];
  let paysCache = [];
  let couponsCache = [];

  function showStatus(msg, type = 'info') {
    if (!statusEl) return;
    statusEl.hidden = !msg;
    statusEl.textContent = msg || '';
    statusEl.className = 'notice' + (type === 'error' ? ' notice-error' : type === 'success' ? ' notice-success' : '');
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
      ...opts
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(body.error || `Error ${res.status}`), { status: res.status });
    return body;
  }

  function switchView(name) {
    ['registrations', 'payments', 'coupons'].forEach(v => {
      const el = document.getElementById('view' + v.charAt(0).toUpperCase() + v.slice(1));
      if (el) el.hidden = v !== name;
    });
    document.querySelectorAll('[data-crm-view]').forEach(b => {
      const active = b.dataset.crmView === name;
      b.setAttribute('aria-pressed', String(active));
      b.className = active ? 'button' : 'button button-outline';
    });
  }

  async function loadCrmData() {
    const params = new URLSearchParams();
    const val = id => document.getElementById(id)?.value?.trim() || '';
    if (val('fSearch')) params.set('q', val('fSearch'));
    if (val('fPayStatus')) params.set('payment_status', val('fPayStatus'));
    if (val('fJobType')) params.set('job_type', val('fJobType'));
    if (val('fCity')) params.set('city', val('fCity'));
    if (val('fStage')) params.set('pipeline_status', val('fStage'));

    const [regData, couponData] = await Promise.all([
      api('/api/admin/offer-2027/registrations?' + params.toString()),
      api('/api/admin/offer-2027/coupons')
    ]);
    regsCache = regData.registrations || [];
    paysCache = regData.payments || [];
    couponsCache = couponData.coupons || [];

    document.getElementById('countRegs').textContent = String(regsCache.length);
    document.getElementById('countPays').textContent = String(paysCache.length);
    document.getElementById('countCoupons').textContent = String(couponsCache.length);

    document.getElementById('crmRegsTable').innerHTML = regsCache.length ? `
      <table class="academy-table">
        <thead><tr><th>Reg ID</th><th>Candidate</th><th>Education &amp; Prefs</th><th>Pricing &amp; Paid</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${regsCache.map(r => `
          <tr>
            <td><code>${esc(r.registration_id)}</code><br><small>${esc((r.created_at || '').slice(0, 10))}</small></td>
            <td><strong>${esc(r.full_name)}</strong><br><small>${esc(r.mobile)} · ${esc(r.city)}</small></td>
            <td><small>${esc(r.highest_qualification)} (${esc(r.experience_type)})<br>${esc(r.preferred_job_type)} · ${esc(r.preferred_work_mode)}</small></td>
            <td><small>Final: ₹${esc(r.final_price)}<br>Paid: <strong>₹${esc(r.paid_amount)}</strong> · Bal: ₹${esc(r.remaining_balance)}<br>Due: ${esc((r.balance_due_date || '-').slice(0, 10))}<br>Agr: ${esc(r.agreement_version || 'NY2027-V1.0')}</small></td>
            <td><span class="badge badge-gold">${esc(r.payment_status)}</span><br><small>${esc(r.pipeline_status)}</small>${r.refund_status && r.refund_status !== 'None' ? `<br><small>Refund: ${esc(r.refund_status)} (₹${esc(r.refundable_amount)})</small>` : ''}</td>
            <td><button type="button" class="button button-outline" data-select-reg="${esc(r.id)}">Manage</button></td>
          </tr>
        `).join('')}</tbody>
      </table>
    ` : '<p class="small-note">No registrations match the current filters.</p>';

    document.getElementById('crmPaymentsTable').innerHTML = paysCache.length ? `
      <table class="academy-table">
        <thead><tr><th>Receipt</th><th>Reg ID</th><th>Type</th><th>Amount</th><th>UTR / Ref</th><th>Proof</th><th>Status</th><th>Verify</th></tr></thead>
        <tbody>${paysCache.map(p => `
          <tr>
            <td><code>${esc(p.receipt_id)}</code></td>
            <td><code>${esc(p.registration_id)}</code></td>
            <td>${esc(p.payment_type)}</td>
            <td>₹${esc(p.amount)}</td>
            <td><code>${esc(p.utr_number || p.transaction_id || '-')}</code><br><small>${esc(p.transaction_date || '')}</small></td>
            <td>${p.proof_file_id ? `<a href="/api/admin/offer-2027/proofs/${esc(p.proof_file_id)}" target="_blank" rel="noopener">View Proof</a>` : '<small>None</small>'}</td>
            <td><span class="badge">${esc(p.status)}</span>${p.rejection_reason ? `<br><small>${esc(p.rejection_reason)}</small>` : ''}</td>
            <td>${p.status === 'Verification Pending' ? `<button type="button" class="button button-primary" data-verify-pay="${esc(p.id)}">Verify</button> <button type="button" class="button button-outline" data-reject-pay="${esc(p.id)}">Reject</button>` : '<small>—</small>'}</td>
          </tr>
        `).join('')}</tbody>
      </table>
    ` : '<p class="small-note">No payments logged yet.</p>';

    document.getElementById('crmCouponsTable').innerHTML = `
      <table class="academy-table">
        <thead><tr><th>Code</th><th>Discount</th><th>Uses</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${couponsCache.map(c => `
          <tr>
            <td><code>${esc(c.code)}</code></td><td>₹${esc(c.discount_amount)}</td><td>${esc(c.usage_count)}</td>
            <td><span class="badge ${Number(c.is_active) === 1 ? 'badge-gold' : ''}">${Number(c.is_active) === 1 ? 'Active' : 'Inactive'}</span></td>
            <td><button type="button" class="button button-outline" data-toggle-coupon="${esc(c.id)}" data-active="${Number(c.is_active) === 1 ? '0' : '1'}" data-discount="${esc(c.discount_amount)}" data-exp="${esc(c.expires_at || '')}">${Number(c.is_active) === 1 ? 'Deactivate' : 'Activate'}</button></td>
          </tr>
        `).join('')}</tbody>
      </table>
    `;
  }

  async function checkSession() {
    try {
      await api('/api/admin/session');
      loginPanel.hidden = true;
      workspace.hidden = false;
      logoutBtn.hidden = false;
      await loadCrmData();
    } catch {
      loginPanel.hidden = false;
      workspace.hidden = true;
      logoutBtn.hidden = true;
    }
  }

  document.querySelectorAll('[data-crm-view]').forEach(b => b.addEventListener('click', () => switchView(b.dataset.crmView)));
  document.getElementById('exportCsvBtn')?.addEventListener('click', () => { window.location.href = '/api/admin/offer-2027/export.csv'; });
  document.getElementById('crmFilterForm')?.addEventListener('submit', e => { e.preventDefault(); loadCrmData(); });

  document.getElementById('loginForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    try {
      await api('/api/admin/login', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))) });
      await checkSession();
    } catch (err) { showStatus(err.message, 'error'); }
  });

  logoutBtn?.addEventListener('click', async () => {
    await api('/api/admin/logout', { method: 'POST' }).catch(() => {});
    loginPanel.hidden = false; workspace.hidden = true; logoutBtn.hidden = true;
  });

  document.getElementById('crmRegsTable')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-select-reg]');
    if (!btn) return;
    const reg = regsCache.find(r => String(r.id) === btn.dataset.selectReg);
    if (!reg) return;
    document.getElementById('crmEditorCard').hidden = false;
    document.getElementById('editRegId').value = String(reg.id);
    document.getElementById('payRegCode').value = reg.registration_id;
    document.getElementById('editStage').value = reg.pipeline_status;
    document.getElementById('editNotes').value = reg.admin_notes || '';
    document.getElementById('editorRegSummary').textContent = `${reg.full_name} (${reg.registration_id}) · Paid: ₹${reg.paid_amount} · Remaining: ₹${reg.remaining_balance}`;
  });

  document.getElementById('pipelineForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    try {
      await api(`/api/admin/offer-2027/registrations/${document.getElementById('editRegId').value}`, {
        method: 'PUT',
        body: JSON.stringify({ pipeline_status: document.getElementById('editStage').value, admin_notes: document.getElementById('editNotes').value })
      });
      showStatus('Pipeline stage saved.', 'success');
      await loadCrmData();
    } catch (err) { showStatus(err.message, 'error'); }
  });

  document.getElementById('adminPayForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const res = await api('/api/admin/offer-2027/payments', {
        method: 'POST',
        body: JSON.stringify({
          registration_id: document.getElementById('payRegCode').value,
          payment_type: document.getElementById('payType').value,
          amount: Number(document.getElementById('payAmount').value),
          transaction_id: document.getElementById('payTxn').value
        })
      });
      showStatus(`Payment recorded (${res.receiptId}).`, 'success');
      document.getElementById('payTxn').value = '';
      await loadCrmData();
    } catch (err) { showStatus(err.message, 'error'); }
  });

  document.getElementById('couponForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    try {
      await api('/api/admin/offer-2027/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: document.getElementById('cCode').value,
          discount_amount: Number(document.getElementById('cDiscount').value),
          expires_at: document.getElementById('cExpiry').value || null
        })
      });
      showStatus('Coupon created.', 'success');
      e.currentTarget.reset();
      await loadCrmData();
    } catch (err) { showStatus(err.message, 'error'); }
  });

  document.getElementById('crmCouponsTable')?.addEventListener('click', async e => {
    const btn = e.target.closest('[data-toggle-coupon]');
    if (!btn) return;
    try {
      await api(`/api/admin/offer-2027/coupons/${btn.dataset.toggleCoupon}`, {
        method: 'PUT',
        body: JSON.stringify({ discount_amount: Number(btn.dataset.discount), is_active: btn.dataset.active === '1', expires_at: btn.dataset.exp || null })
      });
      showStatus('Coupon status updated.', 'success');
      await loadCrmData();
    } catch (err) { showStatus(err.message, 'error'); }
  });

  document.getElementById('crmPaymentsTable')?.addEventListener('click', async e => {
    const vBtn = e.target.closest('[data-verify-pay]');
    const rBtn = e.target.closest('[data-reject-pay]');
    if (!vBtn && !rBtn) return;
    try {
      if (vBtn) {
        const res = await api(`/api/admin/offer-2027/payments/${vBtn.dataset.verifyPay}/verify`, {
          method: 'POST',
          body: JSON.stringify({ action: 'verify' })
        });
        showStatus(`Payment verified. Status: ${res.registration?.payment_status || 'Verified'}.`, 'success');
      } else if (rBtn) {
        const reason = window.prompt('Enter rejection reason:');
        if (!reason || !reason.trim()) return;
        await api(`/api/admin/offer-2027/payments/${rBtn.dataset.rejectPay}/verify`, {
          method: 'POST',
          body: JSON.stringify({ action: 'reject', rejection_reason: reason.trim() })
        });
        showStatus('Payment rejected.', 'success');
      }
      await loadCrmData();
    } catch (err) { showStatus(err.message, 'error'); }
  });

  checkSession();
})();
