/* Interactive client enhancement for Interview Academy landing page and candidate dashboard (Sprint 1 + Sprint 2). */
(() => {
  'use strict';

  const data = window.PlanBAcademyData;
  const ui = window.PlanBAcademyComponents;
  if (!data || !ui) return;

  const e = data.escapeHtml;
  const ENROLLED_KEY = 'pb_academy_enrolled_ids';
  const PRACTISED_KEY = 'pb_academy_practised_ids';
  const STEPS_KEY = 'pb_academy_steps';

  let courses = data.INITIAL_COURSES.slice();
  let questions = data.INITIAL_QUESTIONS.slice();
  let sessionActivities = [];
  let candidateSession = { authenticated: false, candidateEmail: null, enrollments: [], lessonProgress: [], attempts: [], certificates: [] };
  let activeCourseId = null;
  let activeCourseState = null;

  function readIds(key) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(parsed) ? [...new Set(parsed.map(Number).filter(n => Number.isInteger(n) && n > 0))] : [];
    } catch { return []; }
  }

  function writeIds(key, ids) {
    try {
      localStorage.setItem(key, JSON.stringify([...new Set(ids)]));
      return true;
    } catch { return false; }
  }

  function readSteps() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STEPS_KEY) || 'null');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch {}
    return { target_role: true, resume_checked: true, intro_practised: false, core_questions: false };
  }

  function writeSteps(steps) {
    try { localStorage.setItem(STEPS_KEY, JSON.stringify(steps)); } catch {}
  }

  function toggleId(key, id) {
    const current = readIds(key);
    const numId = Number(id);
    const active = current.includes(numId);
    const next = active ? current.filter(v => v !== numId) : [...current, numId];
    writeIds(key, next);
    return !active;
  }

  function pushSessionActivity(title, category, timeLabel = 'Just now (this browser)') {
    sessionActivities.unshift({
      title: String(title || '').slice(0, 140),
      category: String(category || 'Interview Academy').slice(0, 80),
      timeLabel
    });
    sessionActivities = sessionActivities.slice(0, 6);
  }

  async function jsonFetch(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) },
      ...options,
      signal: AbortSignal.timeout(15000)
    });
    const body = await res.json().catch(() => ({}));
    return { res, body };
  }

  // Landing Page Course & Question Bank Controller
  function setupLandingPage() {
    const courseGrid = document.getElementById('academyCourseGrid');
    const courseCount = document.getElementById('academyCourseCount');
    const qbGrid = document.getElementById('questionBankGrid');
    if (!courseGrid && !qbGrid) return;

    let activeCourseCat = 'all';
    let activeAccessType = 'all';

    function renderLandingCourses() {
      if (!courseGrid) return;
      const enrolled = readIds(ENROLLED_KEY);
      const filtered = data.filterCourses(courses, { category: activeCourseCat, access_type: activeAccessType });
      courseGrid.innerHTML = filtered.length
        ? filtered.map(c => ui.renderCourseCard(c, {
            heading: 'h3',
            enrollmentStatus: enrolled.includes(Number(c.id)) ? 'In Progress' : 'Not Enrolled'
          })).join('')
        : '<div class="empty-state"><p>No courses match the selected filters.</p></div>';
      const publishedTotal = courses.filter(c => !c.status || c.status === 'Published').length;
      if (courseCount) courseCount.textContent = `Showing ${filtered.length} of ${publishedTotal} courses`;
      document.querySelectorAll('[data-course-category-filter]').forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.dataset.courseCategoryFilter === activeCourseCat));
      });
      document.querySelectorAll('[data-course-access-filter]').forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.dataset.courseAccessFilter === activeAccessType));
      });
    }

    document.querySelectorAll('[data-course-category-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCourseCat = btn.dataset.courseCategoryFilter || 'all';
        renderLandingCourses();
      });
    });

    document.querySelectorAll('[data-course-access-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeAccessType = btn.dataset.courseAccessFilter || 'all';
        renderLandingCourses();
      });
    });

    courseGrid?.addEventListener('click', event => {
      const btn = event.target.closest('[data-enroll-course]');
      if (!btn) return;
      toggleId(ENROLLED_KEY, btn.dataset.enrollCourse);
      renderLandingCourses();
    });

    const qbSearch = document.getElementById('qbSearch');
    const qbCategory = document.getElementById('qbCategory');
    const qbDifficulty = document.getElementById('qbDifficulty');
    const qbCount = document.getElementById('qbCount');
    const qbEmpty = document.getElementById('qbEmpty');

    function renderLandingQuestions() {
      if (!qbGrid) return;
      const practised = readIds(PRACTISED_KEY);
      const filtered = data.filterQuestions(questions, {
        category: qbCategory ? qbCategory.value : 'all',
        difficulty: qbDifficulty ? qbDifficulty.value : 'all',
        q: qbSearch ? qbSearch.value : ''
      });
      qbGrid.innerHTML = filtered.map(q => ui.renderQuestionCard(q, {
        heading: 'h3',
        practised: practised.includes(Number(q.id))
      })).join('');
      const total = questions.filter(q => !q.status || q.status === 'Published').length;
      if (qbCount) qbCount.textContent = `Showing ${filtered.length} of ${total} questions`;
      if (qbEmpty) qbEmpty.hidden = filtered.length > 0;
    }

    function resetQb() {
      if (qbSearch) qbSearch.value = '';
      if (qbCategory) qbCategory.value = 'all';
      if (qbDifficulty) qbDifficulty.value = 'all';
      renderLandingQuestions();
    }

    document.getElementById('questionBankFilters')?.addEventListener('submit', event => { event.preventDefault(); renderLandingQuestions(); });
    qbSearch?.addEventListener('input', renderLandingQuestions);
    qbCategory?.addEventListener('change', renderLandingQuestions);
    qbDifficulty?.addEventListener('change', renderLandingQuestions);
    document.getElementById('qbReset')?.addEventListener('click', resetQb);
    document.getElementById('qbEmptyReset')?.addEventListener('click', resetQb);

    qbGrid?.addEventListener('click', event => {
      const btn = event.target.closest('[data-practice-question]');
      if (!btn) return;
      toggleId(PRACTISED_KEY, btn.dataset.practiceQuestion);
      renderLandingQuestions();
    });

    renderLandingCourses();
    renderLandingQuestions();
    return { refresh: () => { renderLandingCourses(); renderLandingQuestions(); } };
  }

  // Candidate Dashboard Controller
  function setupDashboardPage() {
    const app = document.getElementById('academyDashboardApp');
    if (!app) return;

    const dashCourseGrid = document.getElementById('dashCourseGrid');
    const dashQuestionGrid = document.getElementById('dashQuestionGrid');
    const dashQuestionSearch = document.getElementById('dashQuestionSearch');
    const activityList = document.getElementById('dashActivityList');
    const sessionSummaryEl = document.getElementById('candidateSessionSummary');
    const certsListEl = document.getElementById('dashCertificatesList');
    const workspaceBody = document.getElementById('workspaceBody');
    const workspaceSubheading = document.getElementById('workspaceSubheading');
    const workspaceAccessBadge = document.getElementById('workspaceAccessBadge');

    let activeDashCategory = 'all';
    let activeDashAccess = 'all';

    function serverEnrollmentFor(courseId) {
      return (candidateSession.enrollments || []).find(item => Number(item.course_id) === Number(courseId));
    }

    function serverCertFor(courseId) {
      return (candidateSession.certificates || []).find(item => Number(item.course_id) === Number(courseId));
    }

    function updateProgressMetrics() {
      const steps = readSteps();
      const totalSteps = 4;
      const doneSteps = ['target_role', 'resume_checked', 'intro_practised', 'core_questions'].filter(k => Boolean(steps[k])).length;
      const profilePct = Math.round((doneSteps / totalSteps) * 100);
      const profileEl = document.getElementById('dashProfilePct');
      const profileBar = document.getElementById('dashProfileBar');
      if (profileEl) profileEl.textContent = profilePct + '%';
      if (profileBar) {
        profileBar.style.width = profilePct + '%';
        profileBar.parentElement?.setAttribute('aria-valuenow', String(profilePct));
      }

      document.querySelectorAll('[data-readiness-step]').forEach(box => {
        box.checked = Boolean(steps[box.dataset.readinessStep]);
      });

      const localEnrolled = readIds(ENROLLED_KEY);
      const serverEnrolledIds = (candidateSession.enrollments || []).map(item => Number(item.course_id));
      const allEnrolledIds = [...new Set([...localEnrolled, ...serverEnrolledIds])];
      const practised = readIds(PRACTISED_KEY);
      const publishedCourses = courses.filter(c => !c.status || c.status === 'Published');
      const publishedQuestions = questions.filter(q => !q.status || q.status === 'Published');

      const cCountEl = document.getElementById('dashCoursesCount');
      const qCountEl = document.getElementById('dashQuestionsCount');
      if (cCountEl) cCountEl.textContent = `${allEnrolledIds.length} / ${publishedCourses.length}`;
      if (qCountEl) qCountEl.textContent = `${practised.length} / ${publishedQuestions.length}`;

      const courseRatio = publishedCourses.length ? allEnrolledIds.length / publishedCourses.length : 0;
      const questionRatio = publishedQuestions.length ? practised.length / publishedQuestions.length : 0;
      const prepPct = Math.min(100, Math.max(10, Math.round((courseRatio * 50) + (questionRatio * 50))));
      const prepEl = document.getElementById('dashPrepPct');
      const prepBar = document.getElementById('dashPrepBar');
      if (prepEl) prepEl.textContent = prepPct + '%';
      if (prepBar) {
        prepBar.style.width = prepPct + '%';
        prepBar.parentElement?.setAttribute('aria-valuenow', String(prepPct));
      }

      function catPct(catNames, base) {
        const matchingQ = publishedQuestions.filter(q => catNames.includes(q.category));
        const doneQ = matchingQ.filter(q => practised.includes(Number(q.id))).length;
        return matchingQ.length ? Math.min(100, Math.max(base, Math.round((doneQ / matchingQ.length) * 100))) : base;
      }
      const hrPct = catPct(['Tell Me About Yourself', 'HR Questions', 'Strengths & Weaknesses'], 25);
      const supPct = catPct(['Customer Support', 'Situational Questions'], 15);
      const salesPct = catPct(['Sales & Telecalling', 'Communication Skills'], 10);
      [['progHr', 'progHrBar', hrPct], ['progSupport', 'progSupportBar', supPct], ['progSales', 'progSalesBar', salesPct]].forEach(([lbl, bar, val]) => {
        const l = document.getElementById(lbl); const b = document.getElementById(bar);
        if (l) l.textContent = val + '%';
        if (b) b.style.width = val + '%';
      });
    }

    function renderActivity() {
      if (!activityList) return;
      const serverItems = (candidateSession.attempts || []).slice(0, 3).map(a => {
        const courseTitle = courses.find(c => Number(c.id) === Number(a.course_id))?.title || `Course #${a.course_id}`;
        return {
          title: `${a.passed ? 'Passed' : 'Attempted'} MCQ Assessment (${a.score_percentage}%) — ${courseTitle}`,
          category: 'Verified Server Assessment',
          timeLabel: (a.submitted_at || '').slice(0, 16).replace('T', ' ')
        };
      });
      const items = [...serverItems, ...sessionActivities, ...data.SAMPLE_RECENT_ACTIVITY].slice(0, 6);
      activityList.innerHTML = items.map(item =>
        `<li><strong>${e(item.title)}</strong><span>${e(item.category)} · ${e(item.timeLabel)}</span></li>`
      ).join('');
    }

    function renderSessionPanel() {
      if (!sessionSummaryEl) return;
      if (!candidateSession.authenticated) {
        sessionSummaryEl.hidden = true;
        sessionSummaryEl.innerHTML = '';
      } else {
        sessionSummaryEl.hidden = false;
        const rowsHtml = (candidateSession.enrollments || []).map(item => {
          const badge = item.access_type === 'PREMIUM'
            ? (Number(item.access_granted) === 1 && item.payment_status === 'Paid'
                ? '<span class="academy-badge-live">Paid &amp; Unlocked</span>'
                : '<span class="academy-badge-coming">Pending Payment</span>')
            : '<span class="academy-badge-live">Free Active</span>';
          return `<li class="academy-session-item">
            <div><strong>${e(item.course_title)}</strong><span>Ref: <code>${e(item.enrollment_ref)}</code></span></div>
            <div class="actions">${badge} <button type="button" class="text-button" data-open-course="${e(item.course_id)}">Open</button></div>
          </li>`;
        }).join('');
        sessionSummaryEl.innerHTML = `
          <div class="academy-session-head">
            <div>
              <strong>Signed in: ${e(candidateSession.candidateEmail)}</strong>
              <p class="small-note">${candidateSession.enrollments.length} course enrolment(s) synced</p>
            </div>
            <button type="button" id="candidateLogoutBtn" class="button button-outline">Sign out</button>
          </div>
          ${rowsHtml ? `<ul class="academy-session-list">${rowsHtml}</ul>` : ''}
        `;
      }

      if (certsListEl) {
        const certs = candidateSession.certificates || [];
        certsListEl.innerHTML = certs.length
          ? certs.map(c => `
              <article class="academy-rec-card">
                <p class="academy-course-cat">${Number(c.revoked) === 1 ? 'Revoked' : 'Verified Certificate'}</p>
                <h3>${e(c.course_title)}</h3>
                <p class="small-note">ID: <code>${e(c.certificate_id)}</code> · Score: <strong>${e(c.score_percentage)}%</strong></p>
                <a class="academy-inline-link" href="/verify-certificate?id=${encodeURIComponent(c.certificate_id)}">View &amp; Verify Certificate</a>
              </article>
            `).join('')
          : '<p class="small-note">No certificates issued in the active candidate session yet.</p>';
      }
    }

    function renderDashCourses() {
      if (!dashCourseGrid) return;
      const localEnrolled = readIds(ENROLLED_KEY);
      const filtered = data.filterCourses(courses, { access_type: activeDashAccess });
      dashCourseGrid.innerHTML = filtered.map(c => {
        const srv = serverEnrollmentFor(c.id);
        const cert = serverCertFor(c.id);
        const status = srv
          ? srv.status
          : (localEnrolled.includes(Number(c.id)) ? 'In Progress' : 'Not Enrolled');
        const accessGranted = srv
          ? (String(c.access_type || 'FREE').toUpperCase() === 'FREE' || (Number(srv.access_granted) === 1 && srv.payment_status === 'Paid'))
          : String(c.access_type || 'FREE').toUpperCase() === 'FREE';
        return ui.renderCourseCard(c, {
          heading: 'h3',
          workspaceMode: true,
          enrollmentStatus: status,
          accessGranted,
          certificateId: cert?.certificate_id || null
        });
      }).join('');
      document.querySelectorAll('[data-dash-access]').forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.dataset.dashAccess === activeDashAccess));
      });
    }

    function renderDashQuestions() {
      if (!dashQuestionGrid) return;
      const practised = readIds(PRACTISED_KEY);
      const filtered = data.filterQuestions(questions, {
        category: activeDashCategory,
        q: dashQuestionSearch ? dashQuestionSearch.value : ''
      });
      dashQuestionGrid.innerHTML = filtered.length
        ? filtered.map(q => ui.renderQuestionCard(q, { heading: 'h3', practised: practised.includes(Number(q.id)) })).join('')
        : '<div class="empty-state"><p>No questions match this category or search.</p></div>';
      document.querySelectorAll('[data-dash-qcat]').forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.dataset.dashQcat === activeDashCategory));
      });
    }

    function renderCertificateBanner(cert) {
      if (!cert) return '';
      const verifyHref = `/verify-certificate?id=${encodeURIComponent(cert.certificate_id)}`;
      return `
        <div class="academy-cert-earned">
          <div>
            <span class="badge badge-gold">Certificate Issued</span>
            <h3>${e(cert.course_title)}</h3>
            <p class="small-note">Recipient: <strong>${e(cert.candidate_name)}</strong> · Score: <strong>${e(cert.score_percentage)}%</strong> · Certificate ID: <code>${e(cert.certificate_id)}</code></p>
          </div>
          <a class="button academy-btn-gold" href="${e(verifyHref)}">Verify &amp; Print Certificate</a>
        </div>
      `;
    }

    function renderWorkspaceView(state, extra = {}) {
      if (!workspaceBody || !state) return;
      const { course, enrolled, accessGranted, paymentStatus, progress, lessons, assessmentData, lastSubmission, feedbackMessage, feedbackType } = state;
      const isPremium = String(course.access_type || 'FREE').toUpperCase() === 'PREMIUM';
      const cert = lastSubmission?.certificate || assessmentData?.certificate || serverCertFor(course.id);

      if (workspaceSubheading) {
        workspaceSubheading.textContent = `${course.title} · ${isPremium ? `Premium (${data.formatPrice(course.price)})` : 'Free Course'} · Passing Score: ${course.passing_percentage || 70}%`;
      }
      if (workspaceAccessBadge) {
        workspaceAccessBadge.textContent = accessGranted ? (enrolled ? 'Enrolled · Unlocked' : 'Free Access') : paymentStatus;
        workspaceAccessBadge.className = accessGranted ? 'academy-badge-live' : 'academy-badge-coming';
      }

      const mandatoryPct = progress?.mandatoryTotal ? Math.round((progress.mandatoryCompleted / progress.mandatoryTotal) * 100) : 0;

      const lockNoticeHtml = isPremium && !accessGranted
        ? `<div class="notice notice-error mt-3">
            <strong>Premium Course Protected Server-Side:</strong> ${enrolled
              ? `Your enrolment status is <em>${e(paymentStatus)}</em>. Full lessons and final assessment remain locked until payment verification is completed by Plan B Careers.`
              : `Enrol using the form on the right (${e(data.formatPrice(course.price))}) to reserve your seat. Free preview lessons below remain readable.`}
            ${enrolled ? `<div class="mt-2"><button type="button" class="button button-outline" id="initiatePaymentBtn" data-course-id="${e(course.id)}">Generate Modular Payment Reference</button></div><div id="paymentRefStatus" class="small-note mt-2"></div>` : ''}
          </div>`
        : (!enrolled
            ? `<div class="notice mt-3"><strong>Not Yet Enrolled:</strong> Enrol for ${isPremium ? e(data.formatPrice(course.price)) : 'Free'} in the side panel with your name, email, and mobile to track mandatory lesson completion, take the final MCQ exam, and earn your certificate.</div>`
            : '');

      const lessonsHtml = (lessons || []).map(lesson => `
        <article class="academy-lesson-item ${lesson.locked ? 'is-locked' : ''} ${lesson.completed ? 'is-completed' : ''}">
          <div class="academy-lesson-head">
            <div>
              <span class="academy-pill">Lesson ${e(lesson.lesson_order)}</span>
              ${lesson.is_mandatory ? '<span class="academy-badge-navy">Mandatory</span>' : '<span class="academy-pill">Optional</span>'}
              ${lesson.is_free_preview ? '<span class="academy-badge-live">Free Preview</span>' : ''}
              ${lesson.locked ? '<span class="academy-badge-coming">Locked (Premium)</span>' : ''}
              ${lesson.completed ? '<span class="badge badge-gold">Completed</span>' : ''}
              <h3>${e(lesson.title)}</h3>
              <p class="small-note">${e(lesson.summary)}</p>
            </div>
            ${!lesson.locked && enrolled && accessGranted
              ? `<button type="button" class="button ${lesson.completed ? 'button-outline' : 'academy-btn-navy'}" data-complete-lesson="${e(lesson.id)}" ${lesson.completed ? 'disabled' : ''}>${lesson.completed ? 'Completed' : 'Mark Completed'}</button>`
              : ''}
          </div>
          ${!lesson.locked && lesson.content_body ? `<div class="academy-lesson-body"><p>${e(lesson.content_body)}</p></div>` : ''}
        </article>
      `).join('');

      let assessmentSectionHtml = '';
      if (enrolled && accessGranted) {
        if (!assessmentData) {
          assessmentSectionHtml = `
            <div class="academy-assessment-box mt-4">
              <div class="academy-card-head">
                <div>
                  <h3>Final Course Assessment (Passing: ${e(course.passing_percentage || 70)}%)</h3>
                  <p class="small-note">Mandatory lessons completed: <strong>${e(progress.mandatoryCompleted)} / ${e(progress.mandatoryTotal)}</strong>. Passing the assessment after mandatory lessons unlocks your certificate.</p>
                </div>
                <div class="actions">
                  <button type="button" class="button academy-btn-gold" id="loadAssessmentBtn" data-course-id="${e(course.id)}">Open Final Assessment</button>
                  ${progress.allMandatoryCompleted && !cert ? `<button type="button" class="button button-outline" id="claimCertificateBtn" data-course-id="${e(course.id)}">Claim Certificate</button>` : ''}
                </div>
              </div>
            </div>
          `;
        } else {
          const qFormHtml = (assessmentData.questions || []).map((q, idx) => `
            <fieldset class="academy-mcq-item">
              <legend><strong>Q${idx + 1}.</strong> ${e(q.question_text)} <span class="small-note">(${e(q.marks)} mark${Number(q.marks) > 1 ? 's' : ''})</span></legend>
              <div class="academy-mcq-options">
                ${['A', 'B', 'C', 'D'].map(letter => `
                  <label class="academy-mcq-opt">
                    <input type="radio" name="q_${e(q.id)}" value="${letter}" required>
                    <span><strong>${letter}.</strong> ${e(q['option_' + letter.toLowerCase()])}</span>
                  </label>
                `).join('')}
              </div>
            </fieldset>
          `).join('');

          const historyHtml = (assessmentData.attempts || []).length
            ? `<div class="mt-3"><strong>Attempt History</strong><ul class="academy-attempt-list">${assessmentData.attempts.map(a => `<li><code>${e(a.attempt_ref)}</code> · <strong>${e(a.score_marks)}/${e(a.total_marks)} (${e(a.score_percentage)}%)</strong> · <span class="${a.passed ? 'text-pass' : 'text-fail'}">${a.passed ? 'Passed' : 'Did Not Pass'}</span></li>`).join('')}</ul></div>`
            : '';

          const reviewHtml = lastSubmission?.review
            ? `<div class="academy-review-box mt-4">
                <div class="notice ${lastSubmission.attempt.passed ? 'notice-success' : 'notice-error'}">
                  <strong>Attempt ${e(lastSubmission.attempt.attemptRef)}:</strong> Scored <strong>${e(lastSubmission.attempt.scoreMarks)} / ${e(lastSubmission.attempt.totalMarks)} (${e(lastSubmission.attempt.scorePercentage)}%)</strong> — Required: ${e(lastSubmission.attempt.passingPercentage)}%.
                  <div>${e(lastSubmission.eligibilityMessage || '')}</div>
                </div>
                <div class="academy-review-list mt-3">
                  ${lastSubmission.review.map((r, i) => `
                    <div class="academy-review-item ${r.isCorrect ? 'is-ok' : 'is-wrong'}">
                      <strong>Q${i + 1}: ${e(r.questionText)}</strong>
                      <p class="small-note">Your answer: <strong>${e(r.selectedOption || 'None')}</strong> · Correct answer: <strong>${e(r.correctOption)}</strong></p>
                      <p class="small-note">${e(r.explanation)}</p>
                    </div>
                  `).join('')}
                </div>
              </div>`
            : '';

          assessmentSectionHtml = `
            <div class="academy-assessment-box mt-4">
              <div class="academy-card-head">
                <div>
                  <h3>Final MCQ Assessment (${e(assessmentData.questions.length)} Questions · ${e(assessmentData.totalMarks)} Marks · Pass: ${e(assessmentData.passingPercentage)}%)</h3>
                  <p class="small-note">Mandatory lessons verified complete: <strong>${e(progress.mandatoryCompleted)} / ${e(progress.mandatoryTotal)}</strong></p>
                </div>
                ${progress.allMandatoryCompleted && !cert ? `<button type="button" class="button button-outline" id="claimCertificateBtn" data-course-id="${e(course.id)}">Claim Certificate</button>` : ''}
              </div>
              <form id="academyAssessmentForm" data-course-id="${e(course.id)}" class="academy-mcq-form mt-3">
                ${qFormHtml}
                <button type="submit" class="button academy-btn-navy mt-3">Submit Assessment for Grading</button>
              </form>
              ${reviewHtml}
              ${historyHtml}
            </div>
          `;
        }
      }

      workspaceBody.innerHTML = `
        ${feedbackMessage ? `<div class="notice ${feedbackType === 'error' ? 'notice-error' : 'notice-success'} mb-3" role="status">${e(feedbackMessage)}</div>` : ''}
        ${cert ? renderCertificateBanner(cert) : ''}
        <div class="academy-progress-wrap">
          <div class="academy-skill-label"><span>Mandatory Lesson Completion</span><span>${e(progress.mandatoryCompleted)} / ${e(progress.mandatoryTotal)} (${mandatoryPct}%)</span></div>
          <div class="academy-progress-track"><div class="academy-progress-fill is-gold" style="width:${mandatoryPct}%"></div></div>
        </div>
        ${lockNoticeHtml}
        <div class="academy-lessons-list mt-3">${lessonsHtml}</div>
        ${assessmentSectionHtml}
      `;
    }

    async function openCourseWorkspace(courseId, opts = {}) {
      activeCourseId = Number(courseId);
      const enrollCourseSelect = document.getElementById('enrollCourse');
      if (enrollCourseSelect) enrollCourseSelect.value = String(activeCourseId);
      if (!workspaceBody) return;
      workspaceBody.innerHTML = '<p>Loading course lessons &amp; access status…</p>';
      const { res, body } = await jsonFetch(`/api/academy/courses/${activeCourseId}/lessons`);
      if (!res.ok) {
        workspaceBody.innerHTML = `<div class="notice notice-error">${e(body.error || 'Could not load course details.')}</div>`;
        return;
      }
      activeCourseState = {
        ...body,
        assessmentData: opts.keepAssessment ? activeCourseState?.assessmentData : null,
        lastSubmission: opts.keepAssessment ? activeCourseState?.lastSubmission : null,
        feedbackMessage: opts.feedbackMessage || '',
        feedbackType: opts.feedbackType || 'success'
      };
      renderWorkspaceView(activeCourseState);
      if (opts.scroll) {
        document.getElementById('courseLearningWorkspace')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    async function loadCandidateSession() {
      const { res, body } = await jsonFetch('/api/academy/session');
      if (res.ok) candidateSession = body;
      renderSessionPanel();
      renderDashCourses();
      updateProgressMetrics();
      renderActivity();
      if (typeof syncAiStudioAuth === 'function') await syncAiStudioAuth();
      if (candidateSession.authenticated && candidateSession.enrollments.length && !activeCourseId) {
        await openCourseWorkspace(candidateSession.enrollments[0].course_id);
      }
    }

    document.getElementById('dashChecklist')?.addEventListener('change', event => {
      const box = event.target.closest('[data-readiness-step]');
      if (!box) return;
      const steps = readSteps();
      steps[box.dataset.readinessStep] = box.checked;
      writeSteps(steps);
      updateProgressMetrics();
    });

    document.querySelectorAll('[data-dash-access]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeDashAccess = btn.dataset.dashAccess || 'all';
        renderDashCourses();
      });
    });

    app.addEventListener('click', async event => {
      const openBtn = event.target.closest('[data-open-course]');
      if (openBtn) {
        const id = Number(openBtn.dataset.openCourse);
        const current = readIds(ENROLLED_KEY);
        if (!current.includes(id)) writeIds(ENROLLED_KEY, [...current, id]);
        await openCourseWorkspace(id, { scroll: true });
        renderDashCourses();
        updateProgressMetrics();
        return;
      }

      const enrollBtn = event.target.closest('[data-enroll-course]');
      if (enrollBtn) {
        const id = Number(enrollBtn.dataset.enrollCourse);
        toggleId(ENROLLED_KEY, id);
        await openCourseWorkspace(id, { scroll: true });
        renderDashCourses();
        updateProgressMetrics();
        return;
      }

      const completeBtn = event.target.closest('[data-complete-lesson]');
      if (completeBtn && activeCourseId) {
        const lessonId = Number(completeBtn.dataset.completeLesson);
        completeBtn.disabled = true;
        const { res, body } = await jsonFetch(`/api/academy/lessons/${lessonId}/complete`, { method: 'POST' });
        if (res.ok) {
          pushSessionActivity('Completed mandatory course lesson', activeCourseState?.course?.category, 'Verified in database');
          await openCourseWorkspace(activeCourseId, {
            keepAssessment: true,
            feedbackMessage: `Lesson marked complete (${body.mandatoryCompleted}/${body.mandatoryTotal} mandatory done).`
          });
          await loadCandidateSession();
        } else {
          completeBtn.disabled = false;
          if (activeCourseState) {
            activeCourseState.feedbackMessage = body.error || 'Unable to complete lesson.';
            activeCourseState.feedbackType = 'error';
            renderWorkspaceView(activeCourseState);
          }
        }
        return;
      }

      if (event.target.id === 'initiatePaymentBtn' && activeCourseId) {
        const { res, body } = await jsonFetch('/api/academy/payments/initiate', {
          method: 'POST',
          body: JSON.stringify({ course_id: activeCourseId, provider: 'modular-manual' })
        });
        const target = document.getElementById('paymentRefStatus');
        if (target) {
          target.textContent = res.ok
            ? `Payment Reference: ${body.paymentRef || ''} (${body.status}). ${body.message}`
            : (body.error || 'Could not initiate modular payment reference.');
        }
        return;
      }

      if (event.target.id === 'loadAssessmentBtn' && activeCourseId) {
        const { res, body } = await jsonFetch(`/api/academy/courses/${activeCourseId}/assessment`);
        if (!res.ok) {
          if (activeCourseState) {
            activeCourseState.feedbackMessage = body.error || 'Assessment unavailable.';
            activeCourseState.feedbackType = 'error';
            renderWorkspaceView(activeCourseState);
          }
          return;
        }
        if (activeCourseState) {
          activeCourseState.assessmentData = body;
          activeCourseState.progress = body.progress || activeCourseState.progress;
          activeCourseState.feedbackMessage = '';
          renderWorkspaceView(activeCourseState);
        }
        return;
      }

      if (event.target.id === 'claimCertificateBtn' && activeCourseId) {
        const { res, body } = await jsonFetch(`/api/academy/courses/${activeCourseId}/certificate`, { method: 'POST' });
        if (activeCourseState) {
          activeCourseState.feedbackMessage = res.ok
            ? 'Verified certificate issued! Open the verification link above anytime.'
            : (body.error || 'Certificate requirements not met.');
          activeCourseState.feedbackType = res.ok ? 'success' : 'error';
          if (body.certificate) {
            activeCourseState.lastSubmission = { ...(activeCourseState.lastSubmission || {}), certificate: body.certificate };
          }
          await loadCandidateSession();
          renderWorkspaceView(activeCourseState);
        }
        return;
      }

      if (event.target.id === 'candidateLogoutBtn') {
        await jsonFetch('/api/academy/session/logout', { method: 'POST' });
        candidateSession = { authenticated: false, candidateEmail: null, enrollments: [], lessonProgress: [], attempts: [], certificates: [] };
        activeCourseState = null;
        renderSessionPanel();
        renderDashCourses();
        if (typeof syncAiStudioAuth === 'function') await syncAiStudioAuth();
        if (activeCourseId) await openCourseWorkspace(activeCourseId);
      }
    });

    workspaceBody?.addEventListener('submit', async event => {
      const form = event.target.closest('#academyAssessmentForm');
      if (!form || !activeCourseId) return;
      event.preventDefault();
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const answers = {};
      for (const [k, v] of fd.entries()) {
        if (k.startsWith('q_')) answers[k.slice(2)] = v;
      }
      const btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = 'Grading…'; }
      const { res, body } = await jsonFetch(`/api/academy/courses/${activeCourseId}/assessment/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers })
      });
      if (!res.ok) {
        if (btn) { btn.disabled = false; btn.textContent = 'Submit Assessment for Grading'; }
        if (activeCourseState) {
          activeCourseState.feedbackMessage = body.error || 'Could not grade assessment.';
          activeCourseState.feedbackType = 'error';
          renderWorkspaceView(activeCourseState);
        }
        return;
      }
      await loadCandidateSession();
      const assessRefresh = await jsonFetch(`/api/academy/courses/${activeCourseId}/assessment`);
      if (activeCourseState) {
        activeCourseState.assessmentData = assessRefresh.res.ok ? assessRefresh.body : activeCourseState.assessmentData;
        activeCourseState.lastSubmission = body;
        activeCourseState.progress = body.progress || activeCourseState.progress;
        activeCourseState.feedbackMessage = body.certificateIssued
          ? `Congratulations! You passed (${body.attempt.scorePercentage}%) and your certificate has been issued.`
          : '';
        activeCourseState.feedbackType = body.attempt.passed ? 'success' : 'error';
        renderWorkspaceView(activeCourseState);
      }
    });

    dashQuestionGrid?.addEventListener('click', event => {
      const btn = event.target.closest('[data-practice-question]');
      if (!btn) return;
      const id = Number(btn.dataset.practiceQuestion);
      const doneNow = toggleId(PRACTISED_KEY, id);
      const q = questions.find(item => Number(item.id) === id);
      if (doneNow && q) pushSessionActivity('Practised "' + q.question_text + '"', q.category);
      renderDashQuestions();
      updateProgressMetrics();
      renderActivity();
    });

    document.querySelectorAll('[data-dash-qcat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeDashCategory = btn.dataset.dashQcat || 'all';
        renderDashQuestions();
      });
    });

    dashQuestionSearch?.addEventListener('input', renderDashQuestions);

    document.getElementById('resetAcademyProgress')?.addEventListener('click', () => {
      try {
        localStorage.removeItem(ENROLLED_KEY);
        localStorage.removeItem(PRACTISED_KEY);
        localStorage.removeItem(STEPS_KEY);
      } catch {}
      sessionActivities = [];
      renderDashCourses();
      renderDashQuestions();
      updateProgressMetrics();
      renderActivity();
    });

    const enrollForm = document.getElementById('academyEnrollForm');
    const enrollResult = document.getElementById('enrollResult');
    if (enrollForm && enrollResult) {
      let busy = false;
      enrollForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (busy || !enrollForm.reportValidity()) return;
        const submitBtn = enrollForm.querySelector('button[type="submit"]');
        const payload = Object.fromEntries(new FormData(enrollForm));
        busy = true;
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Submitting…'; }
        enrollResult.hidden = true;
        try {
          const { res, body } = await jsonFetch('/api/academy/enrollments', {
            method: 'POST',
            body: JSON.stringify(payload)
          });
          enrollResult.hidden = false;
          enrollResult.className = 'notice ' + (res.ok ? 'notice-success' : 'notice-error');
          if (res.ok && body.success) {
            enrollResult.innerHTML = `Enrolment reference: <code>${e(body.enrollmentRef)}</code> (${e(body.courseTitle)}). ${e(body.message)}`;
            toggleId(ENROLLED_KEY, payload.course_id);
            enrollForm.reset();
            await loadCandidateSession();
            await openCourseWorkspace(payload.course_id, { scroll: true });
          } else {
            enrollResult.textContent = body.error || 'Server enrolment storage is currently unavailable.';
          }
        } catch {
          enrollResult.hidden = false;
          enrollResult.className = 'notice notice-error';
          enrollResult.textContent = 'Could not reach the enrolment endpoint. Local course tracking remains available on this browser.';
        } finally {
          busy = false;
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Request Course Enrolment'; }
        }
      });
    }

    const resumeForm = document.getElementById('resumeSessionForm');
    const resumeResult = document.getElementById('resumeResult');
    if (resumeForm && resumeResult) {
      resumeForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!resumeForm.reportValidity()) return;
        const payload = Object.fromEntries(new FormData(resumeForm));
        const { res, body } = await jsonFetch('/api/academy/session/resume', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        resumeResult.hidden = false;
        resumeResult.className = 'notice ' + (res.ok ? 'notice-success' : 'notice-error');
        if (res.ok && body.success) {
          resumeResult.textContent = `Session resumed for ${body.candidateEmail}.`;
          resumeForm.reset();
          await loadCandidateSession();
        } else {
          resumeResult.textContent = body.error || 'Unable to resume session.';
        }
      });
    }

    // Sprint 3: Multilingual Text + Voice AI Interview Studio Controller
    const voice = window.PlanBAcademyVoice;
    const aiGateNotice = document.getElementById('aiAuthGateNotice');
    const aiSetupForm = document.getElementById('aiSessionSetupForm');
    const aiActiveRoom = document.getElementById('aiInterviewActiveRoom');
    const aiQuotaBadge = document.getElementById('aiQuotaBadge');
    const aiLangSelect = document.getElementById('aiLanguageSelect');
    const aiEnglishWrap = document.getElementById('aiEnglishCoachingWrap');
    const aiCapabilityNote = document.getElementById('aiSpeechCapabilityNote');
    const aiRoomMeta = document.getElementById('aiRoomMeta');
    const aiRoomProvider = document.getElementById('aiRoomProvider');
    const aiQuestionEl = document.getElementById('aiCurrentQuestionText');
    const aiSpeakControls = document.getElementById('aiVoiceSpeakControls');
    const aiPlaybackStatus = document.getElementById('aiVoicePlaybackStatus');
    const aiVoiceBar = document.getElementById('aiVoiceRecorderBar');
    const aiMicStartBtn = document.getElementById('aiMicStartBtn');
    const aiMicStopBtn = document.getElementById('aiMicStopBtn');
    const aiMicStatus = document.getElementById('aiMicStatus');
    const aiInterimEl = document.getElementById('aiInterimTranscript');
    const aiAnswerForm = document.getElementById('aiAnswerForm');
    const aiAnswerInput = document.getElementById('aiAnswerInput');
    const aiTurnFeedback = document.getElementById('aiTurnFeedback');
    const aiFinalReportBox = document.getElementById('aiFinalReportBox');
    const aiPastWrap = document.getElementById('aiPastSessionsWrap');
    const aiPastList = document.getElementById('aiPastSessionsList');

    let aiActiveSession = null;
    let aiCurrentQuestion = null;
    let aiUsedVoiceCapture = false;

    const LOCALE_MAP = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' };

    function updateAiSetupCapabilities() {
      if (!aiLangSelect || !aiSetupForm) return;
      const lang = aiLangSelect.value || 'en';
      const modeInput = aiSetupForm.querySelector('input[name="mode"]:checked');
      const mode = modeInput ? modeInput.value : 'TEXT';
      if (aiEnglishWrap) aiEnglishWrap.hidden = !(lang === 'hi' || lang === 'mr');
      if (!aiCapabilityNote) return;
      if (mode !== 'VOICE') {
        aiCapabilityNote.textContent = 'Text mode selected: read prompts and submit written responses in your selected language.';
        return;
      }
      const locale = LOCALE_MAP[lang] || 'en-IN';
      const caps = voice ? voice.probeCapabilities(locale) : { speechRecognitionAvailable: false, ttsAvailable: false, voiceInstalledForLang: false };
      const sttLabel = caps.speechRecognitionAvailable ? `Mic speech-to-text API available for ${locale}` : 'Mic speech recognition unavailable on this browser (text fallback active)';
      const ttsLabel = caps.voiceInstalledForLang
        ? `Audio voice ready (${caps.voiceName})`
        : `Dedicated ${locale} TTS voice not detected on device — on-screen text remains visible`;
      aiCapabilityNote.textContent = `${sttLabel} · ${ttsLabel}. Review and edit your transcript before submission.`;
    }

    function renderAiFeedback(payload) {
      if (!aiTurnFeedback || !payload?.evaluation) return;
      const ev = payload.evaluation;
      const eng = ev.englishImprovement;
      const engHtml = eng ? `
        <div class="academy-english-coach mt-3">
          <h4>English Improvement &amp; Coaching</h4>
          <p class="small-note"><strong>1. Original Answer Transcription:</strong> ${e(eng.originalTranscript)}</p>
          <p class="small-note"><strong>2. Evaluation (${e(aiActiveSession?.language?.toUpperCase() || '')}):</strong> ${e(eng.selectedLanguageEvaluation)}</p>
          <p class="small-note"><strong>3. Suggested Professional English Answer:</strong> ${e(eng.suggestedEnglishAnswer)}</p>
          ${(eng.vocabularyImprovements || []).length ? `<div class="small-note"><strong>4a. Vocabulary Upgrades:</strong><ul>${eng.vocabularyImprovements.map(v => `<li>${e(v)}</li>`).join('')}</ul></div>` : ''}
          ${(eng.grammarImprovements || []).length ? `<div class="small-note"><strong>4b. Grammar &amp; Structure Tips:</strong><ul>${eng.grammarImprovements.map(g => `<li>${e(g)}</li>`).join('')}</ul></div>` : ''}
        </div>
      ` : '';

      aiTurnFeedback.hidden = false;
      aiTurnFeedback.innerHTML = `
        <div class="surface-card">
          <div class="academy-card-head">
            <strong>Turn ${e(payload.turnNumber)} Evaluation</strong>
            <span class="badge badge-gold">Score: ${e(ev.score)} / 100</span>
          </div>
          <p class="mt-2">${e(ev.evaluationSummary)}</p>
          ${(ev.strengths || []).length ? `<p class="small-note"><strong>Strengths:</strong> ${ev.strengths.map(s => e(s)).join(' · ')}</p>` : ''}
          ${(ev.improvements || []).length ? `<p class="small-note"><strong>Improvements:</strong> ${ev.improvements.map(i => e(i)).join(' · ')}</p>` : ''}
          ${engHtml}
        </div>
      `;
    }

    function renderAiFinalReport(report) {
      if (!aiFinalReportBox || !report) return;
      aiFinalReportBox.hidden = false;
      const engHighlightHtml = report.englishCoachingIncluded && (report.englishCoachingHighlights || []).length
        ? `<div class="academy-english-coach mt-3">
            <h4>English Communication Coaching Recap</h4>
            ${report.englishCoachingHighlights.map(item => `<p class="small-note"><strong>Suggested English:</strong> ${e(item.suggestedEnglishAnswer)}</p>`).join('')}
          </div>`
        : '';
      aiFinalReportBox.innerHTML = `
        <div class="academy-cert-earned">
          <div style="width:100%">
            <div class="academy-card-head">
              <div>
                <span class="badge badge-gold">${e(report.languageLabel)} · ${e(report.mode)} Mode</span>
                <h3>${e(report.heading)}</h3>
              </div>
              <strong class="academy-metric-value">${e(report.overallScore)}%</strong>
            </div>
            <p class="mt-2">${e(report.summary)}</p>
            ${(report.topStrengths || []).length ? `<p class="small-note"><strong>Key Strengths:</strong> ${report.topStrengths.map(s => e(s)).join(' · ')}</p>` : ''}
            ${(report.keyImprovements || []).length ? `<p class="small-note"><strong>Priority Next Steps:</strong> ${report.keyImprovements.map(i => e(i)).join(' · ')}</p>` : ''}
            ${engHighlightHtml}
          </div>
        </div>
      `;
    }

    function renderAiActiveState() {
      if (!aiActiveRoom) return;
      if (!aiActiveSession) {
        aiActiveRoom.hidden = true;
        return;
      }
      aiActiveRoom.hidden = false;
      const isVoice = aiActiveSession.mode === 'VOICE';
      const isDone = aiActiveSession.status === 'Completed';
      if (aiRoomProvider) aiRoomProvider.textContent = aiActiveSession.provider_mode || 'structured-rubric';
      if (aiVoiceSpeakControls) aiVoiceSpeakControls.hidden = !isVoice || isDone;
      if (aiVoiceBar) aiVoiceBar.hidden = !isVoice || isDone;
      if (aiAnswerForm) aiAnswerForm.hidden = isDone;

      if (!isDone && aiCurrentQuestion) {
        if (aiRoomMeta) {
          aiRoomMeta.textContent = `Q${aiCurrentQuestion.questionNumber} of ${aiActiveSession.total_questions} · ${aiActiveSession.mode} · ${String(aiActiveSession.language).toUpperCase()}`;
        }
        if (aiQuestionEl) aiQuestionEl.textContent = aiCurrentQuestion.questionText;
        if (isVoice && aiPlaybackStatus) {
          aiPlaybackStatus.hidden = false;
          voice?.speakQuestion(aiCurrentQuestion.questionText, aiCurrentQuestion.speechLocale, msg => {
            aiPlaybackStatus.textContent = msg;
          });
        }
      } else {
        if (aiRoomMeta) aiRoomMeta.textContent = `Session ${aiActiveSession.session_ref} · Completed`;
        if (aiQuestionEl) aiQuestionEl.textContent = 'Interview session completed. Review your final report below.';
      }
    }

    async function syncAiStudioAuth() {
      if (!aiSetupForm || !aiGateNotice) return;
      if (!candidateSession.authenticated) {
        aiGateNotice.hidden = false;
        aiSetupForm.hidden = true;
        if (aiActiveRoom) aiActiveRoom.hidden = true;
        if (aiPastWrap) aiPastWrap.hidden = true;
        if (aiQuotaBadge) aiQuotaBadge.textContent = 'Sign in Required';
        return;
      }
      aiGateNotice.hidden = true;
      aiSetupForm.hidden = false;
      updateAiSetupCapabilities();
      const { res, body } = await jsonFetch('/api/academy/ai-interview/sessions');
      if (res.ok) {
        if (aiQuotaBadge && body.usage) {
          aiQuotaBadge.textContent = `Quota: ${body.usage.remainingToday} / ${body.usage.dailyLimit} turns left today`;
        }
        if (aiPastWrap && aiPastList) {
          const list = body.sessions || [];
          aiPastWrap.hidden = !list.length;
          aiPastList.innerHTML = list.slice(0, 6).map(s => `
            <li class="academy-session-item">
              <div><strong>${e(s.role_track)} (${e(s.mode)} · ${e(String(s.language).toUpperCase())})</strong><span><code>${e(s.session_ref)}</code> · ${e(s.status)}${s.overall_score != null ? ' · Score ' + e(s.overall_score) + '%' : ''}</span></div>
              <button type="button" class="text-button" data-load-ai-session="${e(s.session_ref)}">Open</button>
            </li>
          `).join('');
        }
      }
    }

    aiLangSelect?.addEventListener('change', updateAiSetupCapabilities);
    aiSetupForm?.addEventListener('change', updateAiSetupCapabilities);

    aiSetupForm?.addEventListener('submit', async event => {
      event.preventDefault();
      if (!aiSetupForm.reportValidity()) return;
      const fd = new FormData(aiSetupForm);
      const payload = {
        mode: fd.get('mode'),
        language: fd.get('language'),
        role_track: fd.get('role_track'),
        total_questions: Number(fd.get('total_questions') || 3),
        english_coaching: Boolean(document.getElementById('aiEnglishCoaching')?.checked)
      };
      const startBtn = document.getElementById('startAiSessionBtn');
      if (startBtn) startBtn.disabled = true;
      const { res, body } = await jsonFetch('/api/academy/ai-interview/sessions', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (startBtn) startBtn.disabled = false;
      if (!res.ok) {
        aiGateNotice.hidden = false;
        aiGateNotice.className = 'notice notice-error mt-3';
        aiGateNotice.textContent = body.error || 'Unable to start AI interview session.';
        return;
      }
      aiActiveSession = body.session;
      aiCurrentQuestion = body.currentQuestion;
      aiUsedVoiceCapture = false;
      if (aiAnswerInput) aiAnswerInput.value = '';
      if (aiTurnFeedback) aiTurnFeedback.hidden = true;
      if (aiFinalReportBox) aiFinalReportBox.hidden = true;
      renderAiActiveState();
      await syncAiStudioAuth();
    });

    document.getElementById('aiSpeakQuestionBtn')?.addEventListener('click', () => {
      if (!aiCurrentQuestion) return;
      if (aiPlaybackStatus) aiPlaybackStatus.hidden = false;
      voice?.speakQuestion(aiCurrentQuestion.questionText, aiCurrentQuestion.speechLocale, msg => {
        if (aiPlaybackStatus) aiPlaybackStatus.textContent = msg;
      });
    });

    document.getElementById('aiStopSpeakBtn')?.addEventListener('click', () => {
      voice?.stopSpeaking();
      if (aiPlaybackStatus) aiPlaybackStatus.textContent = 'Audio playback stopped.';
    });

    aiMicStartBtn?.addEventListener('click', () => {
      if (!aiCurrentQuestion || !voice) return;
      aiUsedVoiceCapture = true;
      if (aiMicStopBtn) aiMicStopBtn.disabled = false;
      aiMicStartBtn.disabled = true;
      voice.startRecognition(aiCurrentQuestion.speechLocale, {
        onStatus: msg => { if (aiMicStatus) aiMicStatus.textContent = msg; },
        onInterim: interim => {
          if (aiInterimEl) {
            aiInterimEl.hidden = !interim;
            aiInterimEl.textContent = interim ? `Listening: "${interim}"` : '';
          }
        },
        onFinal: textChunk => {
          if (aiAnswerInput) {
            aiAnswerInput.value = (aiAnswerInput.value ? aiAnswerInput.value.trim() + ' ' : '') + textChunk;
          }
        },
        onError: errMsg => {
          if (aiMicStatus) aiMicStatus.textContent = errMsg;
          aiUsedVoiceCapture = false;
          if (aiMicStopBtn) aiMicStopBtn.disabled = true;
          aiMicStartBtn.disabled = false;
        },
        onEnd: () => {
          if (aiInterimEl) aiInterimEl.hidden = true;
          if (aiMicStopBtn) aiMicStopBtn.disabled = true;
          aiMicStartBtn.disabled = false;
        }
      });
    });

    aiMicStopBtn?.addEventListener('click', () => {
      voice?.stopRecognition();
      if (aiMicStatus) aiMicStatus.textContent = 'Recording stopped. Review or edit your transcript below before submitting.';
    });

    aiAnswerForm?.addEventListener('submit', async event => {
      event.preventDefault();
      if (!aiActiveSession || !aiAnswerForm.reportValidity()) return;
      voice?.stopRecognition();
      const answerText = (aiAnswerInput?.value || '').trim();
      const responseMode = aiActiveSession.mode === 'VOICE'
        ? (aiUsedVoiceCapture ? 'VOICE' : 'VOICE_TEXT_FALLBACK')
        : 'TEXT';
      const btn = document.getElementById('submitAiAnswerBtn');
      if (btn) { btn.disabled = true; btn.textContent = 'Evaluating…'; }
      const { res, body } = await jsonFetch(`/api/academy/ai-interview/sessions/${encodeURIComponent(aiActiveSession.session_ref)}/answer`, {
        method: 'POST',
        body: JSON.stringify({ answer_text: answerText, response_mode: responseMode })
      });
      if (btn) { btn.disabled = false; btn.textContent = 'Submit Answer for AI Evaluation'; }
      if (!res.ok) {
        if (aiTurnFeedback) {
          aiTurnFeedback.hidden = false;
          aiTurnFeedback.innerHTML = `<div class="notice notice-error">${e(body.error || 'Evaluation failed.')}</div>`;
        }
        return;
      }
      renderAiFeedback(body);
      aiActiveSession.status = body.sessionStatus;
      aiCurrentQuestion = body.nextQuestion;
      aiUsedVoiceCapture = false;
      if (aiAnswerInput) aiAnswerInput.value = '';
      if (body.report) renderAiFinalReport(body.report);
      renderAiActiveState();
      await syncAiStudioAuth();
    });

    document.getElementById('finishAiSessionBtn')?.addEventListener('click', async () => {
      if (!aiActiveSession) return;
      voice?.stopRecognition();
      voice?.stopSpeaking();
      const { res, body } = await jsonFetch(`/api/academy/ai-interview/sessions/${encodeURIComponent(aiActiveSession.session_ref)}/finish`, { method: 'POST' });
      if (res.ok && body.report) {
        aiActiveSession.status = 'Completed';
        aiCurrentQuestion = null;
        renderAiFinalReport(body.report);
        renderAiActiveState();
        await syncAiStudioAuth();
      }
    });

    aiPastList?.addEventListener('click', async event => {
      const btn = event.target.closest('[data-load-ai-session]');
      if (!btn) return;
      const { res, body } = await jsonFetch(`/api/academy/ai-interview/sessions/${encodeURIComponent(btn.dataset.loadAiSession)}`);
      if (!res.ok) return;
      aiActiveSession = body.session;
      const turns = body.turns || [];
      if (body.report) {
        aiCurrentQuestion = null;
        renderAiFinalReport(body.report);
      } else {
        const lastTurn = turns[turns.length - 1];
        aiCurrentQuestion = {
          questionNumber: turns.length + 1,
          questionText: lastTurn?.followup_question || 'Continue with your response.',
          language: body.session.language,
          speechLocale: LOCALE_MAP[body.session.language] || 'en-IN'
        };
        if (aiFinalReportBox) aiFinalReportBox.hidden = true;
      }
      renderAiActiveState();
    });

    renderDashCourses();
    renderDashQuestions();
    updateProgressMetrics();
    renderActivity();
    loadCandidateSession().catch(() => {});

    return {
      refresh: () => {
        renderDashCourses();
        renderDashQuestions();
        updateProgressMetrics();
        const select = document.getElementById('enrollCourse');
        if (select) {
          select.innerHTML = courses.filter(c => !c.status || c.status === 'Published')
            .map(c => `<option value="${e(c.id)}">${e(c.title)} (${String(c.access_type || 'FREE').toUpperCase() === 'PREMIUM' ? data.formatPrice(c.price) : 'FREE'})</option>`).join('');
        }
      }
    };
  }

  const landingCtrl = setupLandingPage();
  const dashCtrl = setupDashboardPage();

  // Hydrate live API data if database returns updated admin-managed courses or questions
  (async () => {
    try {
      const [cRes, qRes] = await Promise.all([
        fetch('/api/academy/courses', { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) }),
        fetch('/api/academy/questions', { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
      ]);
      if (cRes.ok) {
        const cBody = await cRes.json();
        if (Array.isArray(cBody.courses) && cBody.courses.length) {
          courses = cBody.courses;
          const badge = document.getElementById('dashDataSourceBadge');
          if (badge && cBody.source === 'database') badge.textContent = 'Synced Catalogue + Server DB';
        }
      }
      if (qRes.ok) {
        const qBody = await qRes.json();
        if (Array.isArray(qBody.questions) && qBody.questions.length) questions = qBody.questions;
      }
      landingCtrl?.refresh();
      dashCtrl?.refresh();
    } catch { /* Static prerendered data stays functional */ }
  })();
})();
