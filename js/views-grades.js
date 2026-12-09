/* StudyVault — Grades: exams and deliverables with the grade received.
   Grades live in content/vault.json → grades: [{ deadline, grade, max, received, notes }]
   ("deadline" is a deadline id; an entry without one needs course, type and title). */
(function () {
  'use strict';
  const SV = window.SV;
  const esc = SV.esc;

  const isGradable = (d) => d.course !== 'all' && (d.type === 'Exam' || /^RD\d/.test(d.type) || d.type === 'FMT');
  const fmtGrade = (g) => (Math.round(g * 100) / 100).toString().replace(/\.0+$/, '');
  const out10 = (g) => (g.max ? (g.grade / g.max) * 10 : g.grade);

  function rows() {
    const grades = SV.vault.grades || [];
    const byDeadline = {};
    grades.forEach((g) => { if (g.deadline) byDeadline[g.deadline] = g; });
    const now = new Date();
    const list = SV.vault.deadlines.filter(isGradable).map((d) => {
      const g = byDeadline[d.id];
      const past = SV.endOfDeadline(d) < now;
      return { course: d.course, type: d.type, title: d.title, date: d.date, grade: g || null, state: g ? 'graded' : past ? 'waiting' : 'upcoming' };
    });
    grades.filter((g) => !g.deadline).forEach((g) => list.push({ course: g.course, type: g.type || 'Grade', title: g.title || '', date: g.date || '', grade: g, state: 'graded' }));
    return list.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  }

  function avg(list) {
    const g = list.filter((r) => r.grade).map((r) => out10(r.grade));
    return g.length ? g.reduce((a, b) => a + b, 0) / g.length : null;
  }

  function badge(r) {
    if (r.state === 'graded') {
      const g = r.grade, max = g.max || 10;
      return '<span class="gr-score"><b>' + fmtGrade(g.grade) + '</b><i>/ ' + fmtGrade(max) + '</i></span>';
    }
    return '<span class="gr-state ' + r.state + '">' + (r.state === 'waiting' ? 'Awaiting grade' : 'Upcoming') + '</span>';
  }

  SV.views.grades = function (view) {
    const all = rows();
    const graded = all.filter((r) => r.state === 'graded');
    const exams = graded.filter((r) => r.type === 'Exam');
    const deliv = graded.filter((r) => r.type !== 'Exam');
    const overall = avg(graded);
    const stat = (v, l) => '<div class="gr-stat"><span class="gr-stat-v">' + v + '</span><span class="gr-stat-l">' + l + '</span></div>';
    const courses = SV.courses().filter((c) => all.some((r) => r.course === c.id));

    view.innerHTML =
      '<header class="page-head"><div><p class="crumb">Grades</p><h1 class="display sm">Grades</h1>' +
      '<p class="page-sub">Every exam and deliverable, with the grade you received. Averages are simple averages out of 10, not the official course weighting.</p></div></header>' +
      '<div class="gr-stats">' +
        stat(overall == null ? '—' : fmtGrade(overall), 'Overall average') +
        stat(exams.length ? fmtGrade(avg(exams)) : '—', 'Exams average') +
        stat(deliv.length ? fmtGrade(avg(deliv)) : '—', 'Deliverables average') +
        stat(graded.length + ' / ' + all.length, 'Graded so far') +
      '</div>' +
      courses.map((c) => {
        const list = all.filter((r) => r.course === c.id);
        const a = avg(list);
        return '<section class="sec gr-course" style="--c:' + c.color + '"><div class="sec-head"><h2><span class="chip-code" style="--c:' + c.color + '">' + esc(c.short) + '</span> ' + esc(c.name) + '</h2>' +
          '<span class="gr-avg">' + (a == null ? 'No grades yet' : 'Average <b>' + fmtGrade(a) + '</b>') + '</span></div>' +
          '<ul class="gr-list">' + list.map((r) =>
            '<li class="gr-row ' + r.state + '"><span class="tag t-' + SV.slug(SV.typeLabel(r.type)) + '">' + esc(r.type) + '</span>' +
            '<span class="gr-title">' + esc(r.title) + (r.grade && r.grade.notes ? '<em>' + esc(r.grade.notes) + '</em>' : '') + '</span>' +
            '<span class="gr-date">' + (r.date ? esc(SV.fmt(r.date, { day: 'numeric', month: 'short', year: 'numeric' })) : '') + '</span>' + badge(r) + '</li>').join('') +
          '</ul></section>';
      }).join('') +
      (all.length ? '' : '<p class="empty">No exams or deliverables yet.</p>');
  };
})();
