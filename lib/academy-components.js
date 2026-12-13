/* Reusable Interview Academy UI components for static generation and progressive browser hydration. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./academy-data'));
  else root.PlanBAcademyComponents = factory(root.PlanBAcademyData);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (academyData) {
  'use strict';

  const e = academyData.escapeHtml;

  const THUMBNAIL_PATHS = {
    hr: '<rect x="14" y="18" width="44" height="36" rx="8" fill="#10233F"/><circle cx="36" cy="31" r="6" fill="#D9B45B"/><path d="M25 46c2.5-5 19.5-5 22 0" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>',
    support: '<rect x="14" y="16" width="44" height="40" rx="10" fill="#10233F"/><path d="M24 36v-2a12 12 0 0 1 24 0v2" stroke="#D9B45B" stroke-width="2.8" fill="none"/><rect x="21" y="34" width="6" height="10" rx="3" fill="#FFFFFF"/><rect x="45" y="34" width="6" height="10" rx="3" fill="#FFFFFF"/>',
    sales: '<rect x="14" y="16" width="44" height="40" rx="10" fill="#10233F"/><path d="M23 45l8-9 6 5 11-13" stroke="#D9B45B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M43 28h5v5" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    voice: '<rect x="14" y="16" width="44" height="40" rx="10" fill="#10233F"/><rect x="32" y="24" width="8" height="15" rx="4" fill="#D9B45B"/><path d="M26 35a10 10 0 0 0 20 0M36 45v4" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" fill="none"/>',
    chat: '<rect x="14" y="16" width="44" height="40" rx="10" fill="#10233F"/><path d="M23 26h26a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H33l-7 5v-5h-3a3 3 0 0 1-3-3V29a3 3 0 0 1 3-3Z" fill="none" stroke="#D9B45B" stroke-width="2.5"/><path d="M27 33h18M27 38h12" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>',
    english: '<rect x="14" y="16" width="44" height="40" rx="10" fill="#10233F"/><text x="36" y="42" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="700" font-size="16" fill="#D9B45B">Aa</text>',
    freshers: '<rect x="14" y="16" width="44" height="40" rx="10" fill="#10233F"/><path d="M36 23l14 7-14 7-14-7 14-7Z" fill="#D9B45B"/><path d="M27 34v8c0 3 4 5 9 5s9-2 9-5v-8" stroke="#FFFFFF" stroke-width="2.3" fill="none"/>',
    resume: '<rect x="14" y="16" width="44" height="40" rx="10" fill="#10233F"/><rect x="25" y="23" width="22" height="26" rx="3" fill="#FFFFFF"/><path d="M29 30h14M29 35h14M29 40h9" stroke="#10233F" stroke-width="2.2" stroke-linecap="round"/><circle cx="44" cy="43" r="5" fill="#D9B45B"/>'
  };

  function renderThumbnail(course) {
    const key = course && THUMBNAIL_PATHS[course.thumbnail_key] ? course.thumbnail_key : 'hr';
    return '<div class="academy-course-thumb" aria-hidden="true">' +
      '<svg viewBox="0 0 72 72" width="72" height="72" role="presentation">' +
      '<rect width="72" height="72" rx="16" fill="#EEF2F8"/>' +
      THUMBNAIL_PATHS[key] +
      '</svg></div>';
  }

  function renderCourseCard(course, options) {
    const opts = options || {};
    const status = opts.enrollmentStatus || 'Not Enrolled';
    const enrolled = status === 'Enrolled' || status === 'In Progress' || status === 'Completed' || status === 'Pending Payment';
    const headingTag = ['h2', 'h3', 'h4'].includes(opts.heading) ? opts.heading : 'h3';
    const isPremium = String(course.access_type || 'FREE').toUpperCase() === 'PREMIUM';
    const accessGranted = opts.accessGranted !== undefined ? Boolean(opts.accessGranted) : !isPremium;
    const priceLabel = isPremium ? academyData.formatPrice(course.price) : 'Free';
    const hasOriginalPrice = isPremium && course.original_price && Number(course.original_price) > Number(course.price || 0);
    const passingPct = Number(course.passing_percentage || 70);
    const hasCert = Boolean(opts.certificateId);

    let buttonLabel = opts.workspaceMode ? 'Open Lessons & Exam' : 'Start Module';
    if (opts.workspaceMode && isPremium && !accessGranted) {
      buttonLabel = status === 'Pending Payment' ? 'Payment Pending · Preview' : 'Locked · View Preview';
    } else if (!opts.workspaceMode && enrolled) {
      buttonLabel = status === 'Completed' ? 'Completed · Review' : (status === 'Pending Payment' ? 'Pending Payment' : 'In Progress · Continue');
    }

    const statusClass = status === 'Pending Payment'
      ? 'is-pending'
      : (enrolled ? 'is-enrolled' : 'is-open');

    return '<article class="academy-course-card" data-course-id="' + e(course.id) + '" data-course-category="' + e(course.category) + '" data-access-type="' + (isPremium ? 'PREMIUM' : 'FREE') + '">' +
      '<div class="academy-course-head">' +
        renderThumbnail(course) +
        '<div class="academy-course-badges">' +
          '<span class="academy-access-pill ' + (isPremium ? 'is-premium' : 'is-free') + '">' + (isPremium ? 'PREMIUM' : 'FREE') + '</span>' +
          '<span class="academy-pill">' + e(course.level || 'All Levels') + '</span>' +
          '<span class="academy-status ' + statusClass + '" data-enrollment-badge>' + e(hasCert ? 'Certified' : status) + '</span>' +
        '</div>' +
      '</div>' +
      '<p class="academy-course-cat">' + e(course.category) + '</p>' +
      '<' + headingTag + ' class="academy-course-title">' + e(course.title) + '</' + headingTag + '>' +
      '<p class="academy-course-desc">' + e(course.description) + '</p>' +
      '<div class="academy-course-pricing">' +
        '<strong class="academy-price-main">' + e(priceLabel) + '</strong>' +
        (hasOriginalPrice ? '<del class="academy-price-orig">' + e(academyData.formatPrice(course.original_price)) + '</del>' : '') +
        '<span class="academy-pass-tag">Pass: ' + e(passingPct) + '%</span>' +
      '</div>' +
      '<div class="academy-course-meta">' +
        '<span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' + e(course.duration) + '</span>' +
      '</div>' +
      '<div class="academy-course-actions">' +
        (opts.workspaceMode
          ? '<button type="button" class="button ' + (isPremium && !accessGranted ? 'button-outline' : 'academy-btn-navy') + '" data-open-course="' + e(course.id) + '">' + e(buttonLabel) + '</button>'
          : '<button type="button" class="button ' + (enrolled ? 'button-outline' : 'academy-btn-gold') + '" data-enroll-course="' + e(course.id) + '" aria-pressed="' + (enrolled ? 'true' : 'false') + '">' + e(buttonLabel) + '</button>') +
      '</div>' +
    '</article>';
  }

  function renderQuestionCard(question, options) {
    const opts = options || {};
    const practised = Boolean(opts.practised);
    const headingTag = ['h2', 'h3', 'h4'].includes(opts.heading) ? opts.heading : 'h3';

    return '<article class="academy-question-card" data-question-id="' + e(question.id) + '" data-question-category="' + e(question.category) + '" data-question-difficulty="' + e(question.difficulty) + '">' +
      '<div class="academy-question-top">' +
        '<div class="academy-question-tags">' +
          '<span class="academy-pill">' + e(question.category) + '</span>' +
          '<span class="academy-diff is-' + e(String(question.difficulty || 'Beginner').toLowerCase()) + '">' + e(question.difficulty || 'Beginner') + '</span>' +
        '</div>' +
        '<button type="button" class="save-job" data-practice-question="' + e(question.id) + '" aria-pressed="' + (practised ? 'true' : 'false') + '" aria-label="' + (practised ? 'Practised' : 'Mark as practised') + ': ' + e(question.question_text) + '">' + (practised ? 'Practised' : 'Mark practised') + '</button>' +
      '</div>' +
      '<' + headingTag + ' class="academy-question-title">' + e(question.question_text) + '</' + headingTag + '>' +
      '<details class="academy-question-guide">' +
        '<summary>Suggested answer structure &amp; improvement tips</summary>' +
        '<div class="academy-guide-body">' +
          '<div><strong>Suggested structure</strong><p>' + e(question.answer_structure) + '</p></div>' +
          '<div><strong>Improvement tips</strong><p>' + e(question.improvement_tips) + '</p></div>' +
        '</div>' +
      '</details>' +
    '</article>';
  }

  return {
    renderCourseCard: renderCourseCard,
    renderQuestionCard: renderQuestionCard
  };
}));
