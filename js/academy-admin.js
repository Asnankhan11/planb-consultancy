/* Protected Admin UI controller for Interview Academy Sprint 2 controls. */
(() => {
  'use strict';

  const escapeHtml = window.PlanBAcademyData?.escapeHtml || (v => String(v ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;'));

  const formatPrice = window.PlanBAcademyData?.formatPrice || (v => (Number(v) > 0 ? '₹' + Number(v) : 'Free'));

  const loginPanel = document.getElementById('loginPanel');
  const workspace = document.getElementById('workspace');
  const logoutBtn = document.getElementById('logoutBtn');
  const statusEl = document.getElementById('statusMessage');

  const countCourses = document.getElementById('countCourses');
  const countQuestions = document.getElementById('countQuestions');
  const countEnrollments = document.getElementById('countEnrollments');
  const countResults = document.getElementById('countResults');
  const countCertificates = document.getElementById('countCertificates');
  const countAiSessions = document.getElementById('countAiSessions');

  const views = {
    courses: document.getElementById('viewCourses'),
    curriculum: document.getElementById('viewCurriculum'),
    questions: document.getElementById('viewQuestions'),
    enrollments: document.getElementById('viewEnrollments'),
    results: document.getElementById('viewResults'),
    certificates: document.getElementById('viewCertificates'),
    ai: document.getElementById('viewAiUsage')
  };

  const coursesListEl = document.getElementById('adminCoursesList');
  const questionsListEl = document.getElementById('adminQuestionsList');
  const enrollmentsListEl = document.getElementById('adminEnrollmentsList');
  const resultsListEl = document.getElementById('adminResultsList');
  const certificatesListEl = document.getElementById('adminCertificatesList');
  const aiSessionsListEl = document.getElementById('adminAiSessionsList');
  const adminAiSummaryBadge = document.getElementById('adminAiSummaryBadge');
  const curriculumCourseSelect = document.getElementById('curriculumCourseSelect');
  const lessonsListEl = document.getElementById('adminLessonsList');
  const mcqListEl = document.getElementById('adminMcqList');

  const courseForm = document.getElementById('courseForm');
  const courseFormHeading = document.getElementById('courseFormHeading');
  const resetCourseBtn = document.getElementById('resetCourseBtn');

  const lessonForm = document.getElementById('lessonForm');
  const lessonFormHeading = document.getElementById('lessonFormHeading');
  const resetLessonBtn = document.getElementById('resetLessonBtn');

  const mcqForm = document.getElementById('mcqForm');
  const mcqFormHeading = document.getElementById('mcqFormHeading');
  const resetMcqBtn = document.getElementById('resetMcqBtn');

  const questionForm = document.getElementById('questionForm');
  const questionFormHeading = document.getElementById('questionFormHeading');
  const resetQuestionBtn = document.getElementById('resetQuestionBtn');

  let coursesCache = [];
  let questionsCache = [];
  let enrollmentsCache = [];
  let resultsCache = [];
  let certificatesCache = [];
  let aiSessionsCache = [];
  let lessonsCache = [];
  let mcqCache = [];

  function showStatus(message, type = 'info') {
    if (!statusEl) return;
    statusEl.hidden = !message;
    statusEl.textContent = message || '';
    statusEl.className = 'notice' + (type === 'error' ? ' notice-error' : type === 'success' ? ' notice-success' : '');
  }

  async function apiJson(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
      ...options,
      signal: AbortSignal.timeout(15000)
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error = new Error(body.error || `Request failed (${res.status}).`);
      error.status = res.status;
      throw error;
    }
    return body;
  }

  function switchView(viewName) {
    Object.entries(views).forEach(([k, el]) => {
      if (el) el.hidden = k !== viewName;
    });
    document.querySelectorAll('[data-admin-view]').forEach(btn => {
      const active = btn.dataset.adminView === viewName;
      btn.setAttribute('aria-pressed', String(active));
      btn.className = active ? 'button' : 'button button-outline';
    });
  }

  function renderCourses() {
    if (countCourses) countCourses.textContent = String(coursesCache.length);
    if (curriculumCourseSelect) {
      const currentVal = curriculumCourseSelect.value;
      curriculumCourseSelect.innerHTML = coursesCache
        .map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.title)} (${escapeHtml(c.access_type || 'FREE')})</option>`)
        .join('');
      if (currentVal && coursesCache.some(c => String(c.id) === currentVal)) {
        curriculumCourseSelect.value = currentVal;
      }
    }
    if (!coursesListEl) return;
    if (!coursesCache.length) {
      coursesListEl.innerHTML = '<div class="empty-state"><p>No courses found in database storage yet.</p></div>';
      return;
    }
    coursesListEl.innerHTML = coursesCache.map(c => {
      const isPremium = String(c.access_type || 'FREE').toUpperCase() === 'PREMIUM';
      return `
        <article class="academy-admin-item">
          <div class="academy-admin-item-head">
            <div>
              <strong>${escapeHtml(c.title)}</strong>
              <div class="academy-card-meta mt-1">
                <span class="badge ${isPremium ? 'badge-gold' : ''}">${isPremium ? 'PREMIUM · ' + escapeHtml(formatPrice(c.price)) : 'FREE'}</span>
                <span class="badge badge-navy">${escapeHtml(c.category)}</span>
                <span class="badge">Pass: ${escapeHtml(c.passing_percentage || 70)}%</span>
                <span class="badge">${escapeHtml(c.mandatory_lesson_count ?? '-')} Mandatory Lessons</span>
                <span class="badge ${c.status === 'Published' ? 'badge-gold' : ''}">${escapeHtml(c.status)}</span>
              </div>
            </div>
            <div class="actions">
              <button type="button" class="button button-outline" data-manage-curriculum="${escapeHtml(c.id)}">Lessons &amp; MCQs</button>
              <button type="button" class="button button-outline" data-edit-course="${escapeHtml(c.id)}">Edit</button>
            </div>
          </div>
          <p class="mt-2">${escapeHtml(c.description)}</p>
        </article>
      `;
    }).join('');
  }

  async function loadCurriculum(courseId) {
    if (!courseId) return;
    try {
      const [lData, mData] = await Promise.all([
        apiJson(`/api/admin/academy/courses/${courseId}/lessons`),
        apiJson(`/api/admin/academy/courses/${courseId}/assessment-questions`)
      ]);
      lessonsCache = Array.isArray(lData.lessons) ? lData.lessons : [];
      mcqCache = Array.isArray(mData.questions) ? mData.questions : [];
      renderLessons();
      renderMcqs();
    } catch (err) {
      showStatus(err.message || 'Unable to load course lessons/MCQs.', 'error');
    }
  }

  function renderLessons() {
    if (!lessonsListEl) return;
    if (!lessonsCache.length) {
      lessonsListEl.innerHTML = '<div class="empty-state"><p>No lessons added to this course yet.</p></div>';
      return;
    }
    lessonsListEl.innerHTML = lessonsCache.map(l => `
      <article class="academy-admin-item">
        <div class="academy-admin-item-head">
          <div>
            <strong>#${escapeHtml(l.lesson_order)} · ${escapeHtml(l.title)}</strong>
            <div class="academy-card-meta mt-1">
              <span class="badge ${Number(l.is_mandatory) === 1 ? 'badge-navy' : ''}">${Number(l.is_mandatory) === 1 ? 'Mandatory' : 'Optional'}</span>
              <span class="badge">${Number(l.is_free_preview) === 1 ? 'Free Preview' : 'Locked on Premium'}</span>
            </div>
          </div>
          <div class="actions">
            <button type="button" class="button button-outline" data-edit-lesson="${escapeHtml(l.id)}">Edit</button>
            <button type="button" class="button button-outline" data-delete-lesson="${escapeHtml(l.id)}">Delete</button>
          </div>
        </div>
        <p class="small-note mt-1">${escapeHtml(l.summary)}</p>
      </article>
    `).join('');
  }

  function renderMcqs() {
    if (!mcqListEl) return;
    if (!mcqCache.length) {
      mcqListEl.innerHTML = '<div class="empty-state"><p>No assessment MCQs configured for this course yet.</p></div>';
      return;
    }
    mcqListEl.innerHTML = mcqCache.map((q, i) => `
      <article class="academy-admin-item">
        <div class="academy-admin-item-head">
          <div>
            <strong>Q${i + 1}: ${escapeHtml(q.question_text)}</strong>
            <div class="academy-card-meta mt-1">
              <span class="badge badge-gold">Answer: ${escapeHtml(q.correct_option)}</span>
              <span class="badge">${escapeHtml(q.marks)} mark(s)</span>
            </div>
          </div>
          <div class="actions">
            <button type="button" class="button button-outline" data-edit-mcq="${escapeHtml(q.id)}">Edit</button>
            <button type="button" class="button button-outline" data-delete-mcq="${escapeHtml(q.id)}">Delete</button>
          </div>
        </div>
        <p class="small-note mt-1">${escapeHtml(q.explanation)}</p>
      </article>
    `).join('');
  }

  function renderQuestions() {
    if (countQuestions) countQuestions.textContent = String(questionsCache.length);
    if (!questionsListEl) return;
    if (!questionsCache.length) {
      questionsListEl.innerHTML = '<div class="empty-state"><p>No questions found in database storage yet.</p></div>';
      return;
    }
    questionsListEl.innerHTML = questionsCache.map(q => `
      <article class="academy-admin-item">
        <div class="academy-admin-item-head">
          <div>
            <strong>${escapeHtml(q.question_text)}</strong>
            <div class="academy-card-meta mt-1">
              <span class="badge badge-navy">${escapeHtml(q.category)}</span>
              <span class="badge">${escapeHtml(q.difficulty)}</span>
              <span class="badge ${q.status === 'Published' ? 'badge-gold' : ''}">${escapeHtml(q.status)}</span>
            </div>
          </div>
          <div class="actions">
            <button type="button" class="button button-outline" data-edit-question="${escapeHtml(q.id)}">Edit</button>
            <button type="button" class="button button-outline" data-delete-question="${escapeHtml(q.id)}">Delete</button>
          </div>
        </div>
      </article>
    `).join('');
  }

  function renderEnrollments() {
    if (countEnrollments) countEnrollments.textContent = String(enrollmentsCache.length);
    if (!enrollmentsListEl) return;
    if (!enrollmentsCache.length) {
      enrollmentsListEl.innerHTML = '<div class="empty-state"><p>No candidate enrolments have been recorded in database storage yet.</p></div>';
      return;
    }
    enrollmentsListEl.innerHTML = `
      <div class="academy-table-wrap">
        <table class="academy-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Candidate</th>
              <th>Contact</th>
              <th>Course</th>
              <th>Payment &amp; Access</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${enrollmentsCache.map(e => {
              const unlocked = Number(e.access_granted) === 1;
              return `
                <tr>
                  <td><code>${escapeHtml(e.enrollment_ref)}</code></td>
                  <td>${escapeHtml(e.candidate_name)}</td>
                  <td>${escapeHtml(e.candidate_email)}<br><small>${escapeHtml(e.candidate_mobile)}</small></td>
                  <td>${escapeHtml(e.course_title)}<br><small>${escapeHtml(e.course_access_type)}${Number(e.course_price) > 0 ? ' · ' + escapeHtml(formatPrice(e.course_price)) : ''}</small></td>
                  <td><span class="badge ${unlocked ? 'badge-gold' : ''}">${escapeHtml(e.payment_status || e.status)}</span></td>
                  <td>
                    ${e.course_access_type === 'PREMIUM'
                      ? (unlocked
                          ? `<button type="button" class="button button-outline" data-revoke-enroll="${escapeHtml(e.id)}">Revoke</button>`
                          : `<button type="button" class="button academy-btn-navy" data-authorize-enroll="${escapeHtml(e.id)}">Verify Payment &amp; Grant Access</button>`)
                      : '<span class="small-note">Free Access</span>'}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderResults() {
    if (countResults) countResults.textContent = String(resultsCache.length);
    if (!resultsListEl) return;
    if (!resultsCache.length) {
      resultsListEl.innerHTML = '<div class="empty-state"><p>No assessment attempts recorded yet.</p></div>';
      return;
    }
    resultsListEl.innerHTML = `
      <div class="academy-table-wrap">
        <table class="academy-table">
          <thead>
            <tr>
              <th>Attempt</th>
              <th>Candidate</th>
              <th>Course</th>
              <th>Score</th>
              <th>Threshold</th>
              <th>Outcome</th>
              <th>Submitted</th>
            </tr>
          </thead>
          <tbody>
            ${resultsCache.map(r => `
              <tr>
                <td><code>${escapeHtml(r.attempt_ref)}</code></td>
                <td>${escapeHtml(r.candidate_name)}<br><small>${escapeHtml(r.candidate_email)}</small></td>
                <td>${escapeHtml(r.course_title)}</td>
                <td>${escapeHtml(r.score_marks)} / ${escapeHtml(r.total_marks)} (${escapeHtml(r.score_percentage)}%)</td>
                <td>${escapeHtml(r.passing_percentage)}%</td>
                <td><span class="badge ${r.passed ? 'badge-gold' : ''}">${r.passed ? 'Passed' : 'Did Not Pass'}</span></td>
                <td>${escapeHtml((r.submitted_at || '').slice(0, 16).replace('T', ' '))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderCertificates() {
    if (countCertificates) countCertificates.textContent = String(certificatesCache.length);
    if (!certificatesListEl) return;
    if (!certificatesCache.length) {
      certificatesListEl.innerHTML = '<div class="empty-state"><p>No certificates issued yet.</p></div>';
      return;
    }
    certificatesListEl.innerHTML = `
      <div class="academy-table-wrap">
        <table class="academy-table">
          <thead>
            <tr>
              <th>Certificate ID</th>
              <th>Candidate</th>
              <th>Course</th>
              <th>Result</th>
              <th>Issued</th>
              <th>Status</th>
              <th>Verify / Action</th>
            </tr>
          </thead>
          <tbody>
            ${certificatesCache.map(c => {
              const revoked = Number(c.revoked) === 1;
              return `
                <tr>
                  <td><code>${escapeHtml(c.certificate_id)}</code></td>
                  <td>${escapeHtml(c.candidate_name)}<br><small>${escapeHtml(c.candidate_email)}</small></td>
                  <td>${escapeHtml(c.course_title)}</td>
                  <td>${escapeHtml(c.score_percentage)}% (Pass ${escapeHtml(c.passing_percentage)}%)</td>
                  <td>${escapeHtml((c.issued_at || '').slice(0, 10))}</td>
                  <td><span class="badge ${revoked ? '' : 'badge-gold'}">${revoked ? 'Revoked' : 'Valid'}</span></td>
                  <td class="actions">
                    <a class="button button-outline" href="/verify-certificate?id=${encodeURIComponent(c.certificate_id)}" target="_blank" rel="noopener">Verify</a>
                    <button type="button" class="button button-outline" data-toggle-cert="${escapeHtml(c.id)}" data-next-revoked="${revoked ? '0' : '1'}">${revoked ? 'Reinstate' : 'Revoke'}</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAiSessions(todayTurns, limitPerCandidate, providerLabel) {
    if (countAiSessions) countAiSessions.textContent = String(aiSessionsCache.length);
    if (adminAiSummaryBadge) {
      adminAiSummaryBadge.textContent = `Today: ${todayTurns} turns · Limit ${limitPerCandidate}/candidate · ${providerLabel}`;
    }
    if (!aiSessionsListEl) return;
    if (!aiSessionsCache.length) {
      aiSessionsListEl.innerHTML = '<div class="empty-state"><p>No AI mock interview sessions recorded yet.</p></div>';
      return;
    }
    aiSessionsListEl.innerHTML = `
      <div class="academy-table-wrap">
        <table class="academy-table">
          <thead>
            <tr>
              <th>Session</th>
              <th>Candidate</th>
              <th>Mode &amp; Language</th>
              <th>Track</th>
              <th>Score</th>
              <th>Provider</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${aiSessionsCache.map(s => `
              <tr>
                <td><code>${escapeHtml(s.session_ref)}</code></td>
                <td>${escapeHtml(s.candidate_name)}<br><small>${escapeHtml(s.candidate_email)}</small></td>
                <td><span class="badge badge-navy">${escapeHtml(s.mode)}</span> <span class="badge">${escapeHtml(String(s.language).toUpperCase())}</span>${s.english_coaching ? ' <span class="badge badge-gold">+EN Tips</span>' : ''}</td>
                <td>${escapeHtml(s.role_track)}</td>
                <td>${s.overall_score != null ? escapeHtml(s.overall_score) + '%' : '-'}</td>
                <td>${escapeHtml(s.provider_mode)}</td>
                <td><span class="badge ${s.status === 'Completed' ? 'badge-gold' : ''}">${escapeHtml(s.status)}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function resetCourseForm() {
    courseForm?.reset();
    if (courseForm?.elements.id) courseForm.elements.id.value = '';
    if (courseForm?.elements.passing_percentage) courseForm.elements.passing_percentage.value = '70';
    if (courseForm?.elements.price) courseForm.elements.price.value = '0';
    if (courseFormHeading) courseFormHeading.textContent = 'Add New Course';
    if (resetCourseBtn) resetCourseBtn.hidden = true;
  }

  function resetLessonForm() {
    lessonForm?.reset();
    if (lessonForm?.elements.id) lessonForm.elements.id.value = '';
    if (lessonFormHeading) lessonFormHeading.textContent = 'Add Course Lesson';
    if (resetLessonBtn) resetLessonBtn.hidden = true;
  }

  function resetMcqForm() {
    mcqForm?.reset();
    if (mcqForm?.elements.id) mcqForm.elements.id.value = '';
    if (mcqFormHeading) mcqFormHeading.textContent = 'Add Assessment MCQ';
    if (resetMcqBtn) resetMcqBtn.hidden = true;
  }

  function resetQuestionForm() {
    questionForm?.reset();
    if (questionForm?.elements.id) questionForm.elements.id.value = '';
    if (questionFormHeading) questionFormHeading.textContent = 'Add Interview Question';
    if (resetQuestionBtn) resetQuestionBtn.hidden = true;
  }

  async function loadAllData() {
    try {
      const [cData, qData, eData, rData, certData, aiData] = await Promise.all([
        apiJson('/api/admin/academy/courses'),
        apiJson('/api/admin/academy/questions'),
        apiJson('/api/admin/academy/enrollments'),
        apiJson('/api/admin/academy/results'),
        apiJson('/api/admin/academy/certificates'),
        apiJson('/api/admin/academy/ai-sessions')
      ]);
      coursesCache = Array.isArray(cData.courses) ? cData.courses : [];
      questionsCache = Array.isArray(qData.questions) ? qData.questions : [];
      enrollmentsCache = Array.isArray(eData.enrollments) ? eData.enrollments : [];
      resultsCache = Array.isArray(rData.results) ? rData.results : [];
      certificatesCache = Array.isArray(certData.certificates) ? certData.certificates : [];
      aiSessionsCache = Array.isArray(aiData.sessions) ? aiData.sessions : [];
      renderCourses();
      renderQuestions();
      renderEnrollments();
      renderResults();
      renderCertificates();
      renderAiSessions(aiData.todayUsageTurns || 0, aiData.dailyLimitPerCandidate || 30, aiData.provider?.label || 'Structured Coach');
      if (curriculumCourseSelect?.value) await loadCurriculum(curriculumCourseSelect.value);
    } catch (err) {
      if (err.status === 401) {
        if (loginPanel) loginPanel.hidden = false;
        if (workspace) workspace.hidden = true;
        if (logoutBtn) logoutBtn.hidden = true;
      } else {
        showStatus(err.message || 'Database storage unavailable. Cannot load Academy records.', 'error');
      }
    }
  }

  async function checkSession() {
    try {
      await apiJson('/api/admin/session');
      if (loginPanel) loginPanel.hidden = true;
      if (workspace) workspace.hidden = false;
      if (logoutBtn) logoutBtn.hidden = false;
      await loadAllData();
    } catch {
      if (loginPanel) loginPanel.hidden = false;
      if (workspace) workspace.hidden = true;
      if (logoutBtn) logoutBtn.hidden = true;
    }
  }

  document.querySelectorAll('[data-admin-view]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.adminView));
  });

  curriculumCourseSelect?.addEventListener('change', () => loadCurriculum(curriculumCourseSelect.value));

  document.getElementById('loginForm')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    showStatus('');
    try {
      const payload = Object.fromEntries(new FormData(form));
      await apiJson('/api/admin/login', { method: 'POST', body: JSON.stringify(payload) });
      form.reset();
      await checkSession();
    } catch (err) {
      showStatus(err.message || 'Sign in failed.', 'error');
    }
  });

  logoutBtn?.addEventListener('click', async () => {
    await apiJson('/api/admin/logout', { method: 'POST' }).catch(() => {});
    if (loginPanel) loginPanel.hidden = false;
    if (workspace) workspace.hidden = true;
    logoutBtn.hidden = true;
    showStatus('Signed out.', 'info');
  });

  resetCourseBtn?.addEventListener('click', resetCourseForm);
  resetLessonBtn?.addEventListener('click', resetLessonForm);
  resetMcqBtn?.addEventListener('click', resetMcqForm);
  resetQuestionBtn?.addEventListener('click', resetQuestionForm);

  coursesListEl?.addEventListener('click', async event => {
    const curBtn = event.target.closest('[data-manage-curriculum]');
    if (curBtn) {
      if (curriculumCourseSelect) curriculumCourseSelect.value = curBtn.dataset.manageCurriculum;
      switchView('curriculum');
      await loadCurriculum(curBtn.dataset.manageCurriculum);
      return;
    }
    const btn = event.target.closest('[data-edit-course]');
    if (!btn) return;
    const item = coursesCache.find(c => String(c.id) === btn.dataset.editCourse);
    if (!item || !courseForm) return;
    courseForm.elements.id.value = String(item.id);
    courseForm.elements.title.value = item.title || '';
    courseForm.elements.category.value = item.category || '';
    courseForm.elements.level.value = item.level || 'Beginner';
    courseForm.elements.access_type.value = item.access_type || 'FREE';
    courseForm.elements.passing_percentage.value = String(item.passing_percentage || 70);
    courseForm.elements.price.value = String(item.price || 0);
    courseForm.elements.original_price.value = item.original_price ? String(item.original_price) : '';
    courseForm.elements.duration.value = item.duration || '';
    courseForm.elements.status.value = item.status || 'Published';
    courseForm.elements.thumbnail_key.value = item.thumbnail_key || 'hr';
    courseForm.elements.description.value = item.description || '';
    if (courseFormHeading) courseFormHeading.textContent = `Edit Course #${item.id}`;
    if (resetCourseBtn) resetCourseBtn.hidden = false;
    courseForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  courseForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!courseForm.reportValidity()) return;
    const raw = Object.fromEntries(new FormData(courseForm));
    const editId = raw.id;
    delete raw.id;
    showStatus('');
    try {
      const res = await apiJson(editId ? `/api/admin/academy/courses/${editId}` : '/api/admin/academy/courses', {
        method: editId ? 'PUT' : 'POST',
        body: JSON.stringify(raw)
      });
      showStatus(res.message || 'Course saved.', 'success');
      resetCourseForm();
      await loadAllData();
    } catch (err) {
      showStatus(err.message || 'Failed to save course.', 'error');
    }
  });

  lessonsListEl?.addEventListener('click', async event => {
    const editBtn = event.target.closest('[data-edit-lesson]');
    if (editBtn) {
      const item = lessonsCache.find(l => String(l.id) === editBtn.dataset.editLesson);
      if (!item || !lessonForm) return;
      lessonForm.elements.id.value = String(item.id);
      lessonForm.elements.title.value = item.title || '';
      lessonForm.elements.lesson_order.value = String(item.lesson_order || 1);
      lessonForm.elements.is_mandatory.value = String(Number(item.is_mandatory) === 1 ? '1' : '0');
      lessonForm.elements.is_free_preview.value = String(Number(item.is_free_preview) === 1 ? '1' : '0');
      lessonForm.elements.summary.value = item.summary || '';
      lessonForm.elements.content_body.value = item.content_body || '';
      if (lessonFormHeading) lessonFormHeading.textContent = `Edit Lesson #${item.id}`;
      if (resetLessonBtn) resetLessonBtn.hidden = false;
      return;
    }
    const delBtn = event.target.closest('[data-delete-lesson]');
    if (delBtn) {
      try {
        const res = await apiJson(`/api/admin/academy/lessons/${delBtn.dataset.deleteLesson}`, { method: 'DELETE' });
        showStatus(res.message || 'Lesson deleted.', 'success');
        await loadCurriculum(curriculumCourseSelect?.value);
      } catch (err) {
        showStatus(err.message || 'Failed to delete lesson.', 'error');
      }
    }
  });

  lessonForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!lessonForm.reportValidity()) return;
    const courseId = curriculumCourseSelect?.value;
    if (!courseId) return;
    const raw = Object.fromEntries(new FormData(lessonForm));
    const editId = raw.id;
    delete raw.id;
    try {
      const res = await apiJson(editId ? `/api/admin/academy/lessons/${editId}` : `/api/admin/academy/courses/${courseId}/lessons`, {
        method: editId ? 'PUT' : 'POST',
        body: JSON.stringify(raw)
      });
      showStatus(res.message || 'Lesson saved.', 'success');
      resetLessonForm();
      await loadCurriculum(courseId);
      await loadAllData();
    } catch (err) {
      showStatus(err.message || 'Failed to save lesson.', 'error');
    }
  });

  mcqListEl?.addEventListener('click', async event => {
    const editBtn = event.target.closest('[data-edit-mcq]');
    if (editBtn) {
      const item = mcqCache.find(q => String(q.id) === editBtn.dataset.editMcq);
      if (!item || !mcqForm) return;
      mcqForm.elements.id.value = String(item.id);
      mcqForm.elements.question_text.value = item.question_text || '';
      mcqForm.elements.option_a.value = item.option_a || '';
      mcqForm.elements.option_b.value = item.option_b || '';
      mcqForm.elements.option_c.value = item.option_c || '';
      mcqForm.elements.option_d.value = item.option_d || '';
      mcqForm.elements.correct_option.value = item.correct_option || 'A';
      mcqForm.elements.marks.value = String(item.marks || 1);
      mcqForm.elements.explanation.value = item.explanation || '';
      if (mcqFormHeading) mcqFormHeading.textContent = `Edit MCQ #${item.id}`;
      if (resetMcqBtn) resetMcqBtn.hidden = false;
      return;
    }
    const delBtn = event.target.closest('[data-delete-mcq]');
    if (delBtn) {
      try {
        const res = await apiJson(`/api/admin/academy/assessment-questions/${delBtn.dataset.deleteMcq}`, { method: 'DELETE' });
        showStatus(res.message || 'Assessment MCQ deleted.', 'success');
        await loadCurriculum(curriculumCourseSelect?.value);
      } catch (err) {
        showStatus(err.message || 'Failed to delete MCQ.', 'error');
      }
    }
  });

  mcqForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!mcqForm.reportValidity()) return;
    const courseId = curriculumCourseSelect?.value;
    if (!courseId) return;
    const raw = Object.fromEntries(new FormData(mcqForm));
    const editId = raw.id;
    delete raw.id;
    try {
      const res = await apiJson(editId ? `/api/admin/academy/assessment-questions/${editId}` : `/api/admin/academy/courses/${courseId}/assessment-questions`, {
        method: editId ? 'PUT' : 'POST',
        body: JSON.stringify(raw)
      });
      showStatus(res.message || 'Assessment MCQ saved.', 'success');
      resetMcqForm();
      await loadCurriculum(courseId);
    } catch (err) {
      showStatus(err.message || 'Failed to save MCQ.', 'error');
    }
  });

  questionsListEl?.addEventListener('click', async event => {
    const editBtn = event.target.closest('[data-edit-question]');
    if (editBtn) {
      const item = questionsCache.find(q => String(q.id) === editBtn.dataset.editQuestion);
      if (!item || !questionForm) return;
      questionForm.elements.id.value = String(item.id);
      questionForm.elements.question_text.value = item.question_text || '';
      questionForm.elements.category.value = item.category || '';
      questionForm.elements.difficulty.value = item.difficulty || 'Beginner';
      questionForm.elements.status.value = item.status || 'Published';
      questionForm.elements.answer_structure.value = item.answer_structure || '';
      questionForm.elements.improvement_tips.value = item.improvement_tips || '';
      if (questionFormHeading) questionFormHeading.textContent = `Edit Question #${item.id}`;
      if (resetQuestionBtn) resetQuestionBtn.hidden = false;
      questionForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    const delBtn = event.target.closest('[data-delete-question]');
    if (delBtn) {
      try {
        const res = await apiJson(`/api/admin/academy/questions/${delBtn.dataset.deleteQuestion}`, { method: 'DELETE' });
        showStatus(res.message || 'Question deleted.', 'success');
        await loadAllData();
      } catch (err) {
        showStatus(err.message || 'Failed to delete question.', 'error');
      }
    }
  });

  questionForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!questionForm.reportValidity()) return;
    const raw = Object.fromEntries(new FormData(questionForm));
    const editId = raw.id;
    delete raw.id;
    try {
      const res = await apiJson(editId ? `/api/admin/academy/questions/${editId}` : '/api/admin/academy/questions', {
        method: editId ? 'PUT' : 'POST',
        body: JSON.stringify(raw)
      });
      showStatus(res.message || 'Question saved.', 'success');
      resetQuestionForm();
      await loadAllData();
    } catch (err) {
      showStatus(err.message || 'Failed to save question.', 'error');
    }
  });

  enrollmentsListEl?.addEventListener('click', async event => {
    const authBtn = event.target.closest('[data-authorize-enroll]');
    if (authBtn) {
      try {
        const res = await apiJson(`/api/admin/academy/enrollments/${authBtn.dataset.authorizeEnroll}/authorize`, {
          method: 'POST',
          body: JSON.stringify({ action: 'authorize', notes: 'Payment verified in admin workspace.' })
        });
        showStatus(res.message || 'Enrolment authorised.', 'success');
        await loadAllData();
      } catch (err) {
        showStatus(err.message || 'Authorisation failed.', 'error');
      }
      return;
    }
    const revBtn = event.target.closest('[data-revoke-enroll]');
    if (revBtn) {
      try {
        const res = await apiJson(`/api/admin/academy/enrollments/${revBtn.dataset.revokeEnroll}/authorize`, {
          method: 'POST',
          body: JSON.stringify({ action: 'revoke' })
        });
        showStatus(res.message || 'Access revoked.', 'success');
        await loadAllData();
      } catch (err) {
        showStatus(err.message || 'Unable to revoke access.', 'error');
      }
    }
  });

  certificatesListEl?.addEventListener('click', async event => {
    const btn = event.target.closest('[data-toggle-cert]');
    if (!btn) return;
    try {
      const res = await apiJson(`/api/admin/academy/certificates/${btn.dataset.toggleCert}/revoke`, {
        method: 'PUT',
        body: JSON.stringify({ revoked: btn.dataset.nextRevoked === '1' })
      });
      showStatus(res.message || 'Certificate updated.', 'success');
      await loadAllData();
    } catch (err) {
      showStatus(err.message || 'Failed to update certificate.', 'error');
    }
  });

  checkSession();
})();
