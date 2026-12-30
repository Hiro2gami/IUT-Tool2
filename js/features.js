/* ------------------------------------------------------------- */
/* قابلیت‌های جدید: داشبورد امتحان/ددلاین، وارد کردن از بهستان،  */
/* شبیه‌ساز معکوس معدل، وقت خالی مشترک، اتصال تمرکز به درس‌ها   */
/* ------------------------------------------------------------- */

const FEATURE_DAY_NAMES = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];
const FOCUS_LOG_KEY = 'iut_focus_log_v1';

function escapeFeatureHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function normalizeFaDigits(text) {
  return String(text == null ? '' : text)
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک')
    .replace(/٫/g, '.');
}

/* ================= ۱) داشبورد امتحان و ددلاین ================= */

function featureDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function featureCountdown(date, now) {
  const startOf = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const diffDays = Math.round((startOf(date) - startOf(now)) / 86400000);
  const hasTime = date.getHours() !== 0 || date.getMinutes() !== 0;
  const timeText = hasTime ? ` ساعت ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}` : '';
  let text;
  if (diffDays < 0) text = `${Math.abs(diffDays)} روز گذشته`;
  else if (diffDays === 0) text = 'امروز';
  else if (diffDays === 1) text = 'فردا';
  else text = `${diffDays} روز دیگر`;
  const urgency = diffDays <= 0 ? 'today' : diffDays <= 2 ? 'soon' : diffDays <= 7 ? 'week' : 'later';
  return { diffDays, text: text + timeText, urgency };
}

/* ادغام ددلاین‌های دستی و رویدادهای دانشگاهی، حذف تکراری و گذشته */
function mergeUpcomingItems(deadlines, upcoming, now, limit) {
  const ref = now ? new Date(now) : new Date();
  const startToday = new Date(ref); startToday.setHours(0, 0, 0, 0);
  const seen = new Map();
  const push = (item, source) => {
    if (!item || !item.title || !item.date) return;
    // Date-only strings (manual deadlines) are local dates, not UTC instants;
    // parsing them as UTC would show a bogus 03:30 time in Tehran.
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(String(item.date).trim());
    const date = dateOnly
      ? new Date(...String(item.date).trim().split('-').map((v, i) => i === 1 ? Number(v) - 1 : Number(v)))
      : new Date(item.date);
    if (Number.isNaN(date.getTime()) || date < startToday) return;
    const key = `${String(item.title).trim().replace(/\s+/g, ' ')}|${featureDateKey(date)}`;
    if (seen.has(key)) return;
    const cd = featureCountdown(date, ref);
    seen.set(key, {
      title: String(item.title).trim(),
      course: item.course || '',
      type: item.type || '',
      date: date.toISOString(),
      dateObj: date,
      source,
      countdownText: cd.text,
      diffDays: cd.diffDays,
      urgency: cd.urgency
    });
  };
  (Array.isArray(upcoming) ? upcoming : []).forEach(i => push(i, 'دانشگاه'));
  (Array.isArray(deadlines) ? deadlines : []).forEach(i => push(i, 'ددلاین من'));
  const sorted = [...seen.values()].sort((a, b) => a.dateObj - b.dateObj);
  return (limit ? sorted.slice(0, limit) : sorted).map(({ dateObj, ...rest }) => rest);
}

function renderHomeUpcoming() {
  const container = document.getElementById('homeUpcomingList');
  if (!container) return;
  const deadlines = (typeof deadlinesList !== 'undefined' && Array.isArray(deadlinesList)) ? deadlinesList : [];
  const upcoming = (typeof universityUpdatesData !== 'undefined' && universityUpdatesData && Array.isArray(universityUpdatesData.upcoming))
    ? universityUpdatesData.upcoming : [];
  const items = mergeUpcomingItems(deadlines, upcoming, new Date(), 5);
  if (items.length === 0) {
    container.innerHTML = '<div class="updates-empty">فعلاً امتحان یا مهلت پیش‌رویی ثبت نشده است. از بخش ددلاین‌ها اضافه کن یا منتظر چک بعدی دانشگاه باش 🌿</div>';
    return;
  }
  container.innerHTML = items.map(item => `
    <div class="home-upcoming-item urgency-${item.urgency}">
      <div class="home-upcoming-main">
        <strong>${escapeFeatureHtml(item.title)}</strong>
        <span>${escapeFeatureHtml([item.course, item.type].filter(Boolean).join(' ـ '))}${item.course || item.type ? ' ـ ' : ''}${escapeFeatureHtml(item.source)}</span>
      </div>
      <span class="home-upcoming-countdown">${escapeFeatureHtml(item.countdownText)}</span>
    </div>`).join('');
}

/* ================= ۲) وارد کردن درس از متن بهستان ================= */

const BEHESTAN_DAY_ALIASES = [
  ['پنج‌شنبه', 5], ['پنج شنبه', 5], ['پنجشنبه', 5],
  ['چهارشنبه', 4], ['چهار شنبه', 4], ['چهارشنبه', 4],
  ['سه‌شنبه', 3], ['سه شنبه', 3], ['سهشنبه', 3],
  ['یکشنبه', 1], ['یک شنبه', 1], ['دوشنبه', 2], ['دو شنبه', 2],
  ['شنبه', 0], ['جمعه', 6]
];

function parseTimeToken(h, m) {
  const hour = parseInt(h, 10);
  const min = m ? parseInt(m, 10) : 0;
  if (Number.isNaN(hour) || hour < 0 || hour > 23 || min < 0 || min > 59) return null;
  return hour + min / 60;
}

/* استخراج همه جلسات (روز + بازه ساعت) از یک تکه متن */
function extractSessionsFromText(text) {
  const sessions = [];
  const dayPattern = BEHESTAN_DAY_ALIASES.map(([name]) => name.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')).join('|');
  const re = new RegExp(`(${dayPattern})[^\\d]{0,12}?(\\d{1,2})(?::(\\d{2}))?\\s*(?:-|–|—|تا|الی)\\s*(\\d{1,2})(?::(\\d{2}))?`, 'g');
  let match;
  while ((match = re.exec(text)) !== null) {
    const dayEntry = BEHESTAN_DAY_ALIASES.find(([name]) => name === match[1]);
    const start = parseTimeToken(match[2], match[3]);
    const end = parseTimeToken(match[4], match[5]);
    if (!dayEntry || start === null || end === null || end <= start) continue;
    const session = { day: dayEntry[1], start, end };
    if (!sessions.some(s => s.day === session.day && s.start === session.start && s.end === session.end)) {
      sessions.push(session);
    }
  }
  return sessions;
}

function cleanCourseName(raw) {
  let name = String(raw || '');
  const dayPattern = BEHESTAN_DAY_ALIASES.map(([n]) => n).join('|');
  name = name
    .replace(new RegExp(`(${dayPattern})[^\\d]{0,12}?\\d{1,2}(?::\\d{2})?\\s*(?:-|–|—|تا|الی)\\s*\\d{1,2}(?::\\d{2})?`, 'g'), ' ')
    .replace(/\d{5,}(?:-\d+)?/g, ' ')
    .replace(/\d+(?:\.\d+)?\s*واحد/g, ' ')
    .replace(/(?:یک|دو|سه|چهار|پنج|شش)\s*واحد/g, ' ')
    .replace(/(?:نام درس|کد درس|کد گروه|گروه|واحد|استاد|مدرس|ظرفیت|نوع درس|دانشکده|کد)\s*[:：]?/g, ' ')
    .replace(/[|،,;:：\-–—_()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // حذف اعداد تنها و تکه‌های خیلی کوتاه
  name = name.split(' ').filter(w => w && !/^\d+$/.test(w)).join(' ').trim();
  return name;
}

/*
 * تجزیه متن پیست‌شده از بهستان به فهرست درس‌ها.
 * خروجی: [{ name, code, units, instructor, sessions: [{day,start,end}] }]
 * day: 0=شنبه ... 6=جمعه ، start/end: ساعت اعشاری
 */
function parseBehestanText(rawText) {
  const text = normalizeFaDigits(rawText || '');
  if (!text.trim()) return [];
  const rawLines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const lines = [];
  for (const rawLine of rawLines) {
    const codeMatches = [...rawLine.matchAll(/\b(?:\d{5,}-\d+|\d{7,})\b/g)];
    if (codeMatches.length <= 1) { lines.push(rawLine); continue; }
    // چند درس در یک خط: مرز هر درس پایان آخرین جلسه قبل از کد بعدی است
    let start = 0;
    for (let i = 1; i < codeMatches.length; i++) {
      const before = rawLine.slice(start, codeMatches[i].index);
      const dayPattern = BEHESTAN_DAY_ALIASES.map(([n]) => n).join('|');
      const sessionRe = new RegExp(`(?:${dayPattern})[^\\d]{0,12}?\\d{1,2}(?::\\d{2})?\\s*(?:-|–|—|تا|الی)\\s*\\d{1,2}(?::\\d{2})?`, 'g');
      let lastEnd = -1, m;
      while ((m = sessionRe.exec(before)) !== null) lastEnd = m.index + m[0].length;
      const boundary = lastEnd > 0 ? start + lastEnd : codeMatches[i].index;
      lines.push(rawLine.slice(start, boundary).trim());
      start = boundary;
    }
    lines.push(rawLine.slice(start).trim());
  }
  const courses = [];
  let current = null;
  let pendingName = '';

  const flush = () => { if (current && (current.name || current.code)) courses.push(current); current = null; };

  for (const line of lines) {
    const codeMatch = line.match(/\b(\d{5,}-\d+|\d{7,})\b/);
    const sessions = extractSessionsFromText(line);
    let unitsMatch = line.match(/(\d+(?:\.\d+)?)\s*واحد/) || line.match(/واحد\s*[:：]?\s*(\d+(?:\.\d+)?)/);
    if (!unitsMatch) {
      const wordMatch = line.match(/(یک|دو|سه|چهار|پنج|شش)\s*واحد/);
      if (wordMatch) unitsMatch = [wordMatch[0], { 'یک': 1, 'دو': 2, 'سه': 3, 'چهار': 4, 'پنج': 5, 'شش': 6 }[wordMatch[1]]];
    }
    const instructorMatch = line.match(/(?:استاد|مدرس)\s*[:：]\s*([^\d|،,]+)/) || line.match(/(دکتر\s+[^\d|،,]+)/);
    const instructor = instructorMatch ? instructorMatch[1].trim().replace(/\s+/g, ' ') : '';
    let name = cleanCourseName(line);
    if (instructor) name = cleanCourseName(name.replace(instructor, ' '));
    const hasName = name.length >= 2;

    if (codeMatch || (hasName && sessions.length > 0 && (!current || current.sessions.length > 0))) {
      // شروع درس جدید
      flush();
      current = {
        name: hasName ? name : pendingName,
        code: codeMatch ? codeMatch[1] : '',
        units: unitsMatch ? parseFloat(unitsMatch[1]) : 3,
        instructor,
        sessions: [...sessions]
      };
      pendingName = '';
    } else if (current) {
      sessions.forEach(s => {
        if (!current.sessions.some(x => x.day === s.day && x.start === s.start && x.end === s.end)) current.sessions.push(s);
      });
      if (!current.name && hasName) current.name = name;
      if (!current.instructor && instructor) current.instructor = instructor;
      if (unitsMatch && line.includes('واحد')) current.units = parseFloat(unitsMatch[1]);
    } else if (hasName) {
      pendingName = name;
      if (sessions.length > 0) {
        current = { name, code: '', units: unitsMatch ? parseFloat(unitsMatch[1]) : 3, instructor, sessions: [...sessions] };
        pendingName = '';
      }
    }
  }
  flush();
  return courses
    .filter(c => c.name || c.code)
    .map(c => ({
      name: c.name || `درس ${c.code}`,
      code: c.code || '',
      units: Math.min(Math.max(Math.round(c.units) || 3, 1), 6),
      instructor: c.instructor || '',
      sessions: c.sessions
    }));
}

function sessionsConflict(a, b) {
  return a.day === b.day && a.start < b.end && a.end > b.start;
}

function findCourseWarnings(course, existingCourses) {
  const warnings = [];
  const existing = Array.isArray(existingCourses) ? existingCourses : [];
  if (course.code && existing.some(c => c.code && c.code.trim() === course.code.trim())) {
    warnings.push('تکراری: همین کد در پلن هست');
  } else if (existing.some(c => c.name && c.name.trim() === course.name.trim())) {
    warnings.push('تکراری: درسی با همین نام در پلن هست');
  }
  for (const other of existing) {
    for (const s of course.sessions) {
      for (const os of (other.sessions || [])) {
        if (sessionsConflict(s, os)) {
          warnings.push(`تداخل ${FEATURE_DAY_NAMES[s.day]} با «${other.name}»`);
        }
      }
    }
  }
  if (course.sessions.length === 0) warnings.push('جلسه‌ای از متن خوانده نشد');
  return [...new Set(warnings)];
}

let behestanPreviewCourses = [];

function previewBehestanImport() {
  const textarea = document.getElementById('behestanPasteInput');
  const container = document.getElementById('behestanPreview');
  if (!textarea || !container) return;
  behestanPreviewCourses = parseBehestanText(textarea.value);
  if (behestanPreviewCourses.length === 0) {
    container.innerHTML = '<div class="updates-empty">درسی از این متن خوانده نشد. متن صفحه انتخاب واحد بهستان را کامل پیست کن؛ نام درس، کد و ساعت کلاس باید داخلش باشد.</div>';
    return;
  }
  const existing = (typeof getActivePlan === 'function') ? getActivePlan().courses : [];
  container.innerHTML = behestanPreviewCourses.map((course, idx) => {
    const warnings = findCourseWarnings(course, existing);
    const sessionsText = course.sessions.length
      ? course.sessions.map(s => `${FEATURE_DAY_NAMES[s.day]} ${formatTime(s.start)}-${formatTime(s.end)}`).join(' ، ')
      : 'بدون جلسه';
    return `
      <label class="behestan-preview-item">
        <input type="checkbox" class="behestan-preview-check" data-idx="${idx}" ${warnings.length ? '' : 'checked'}>
        <span class="behestan-preview-main">
          <strong>${escapeFeatureHtml(course.name)}</strong>
          <span>${course.code ? `کد ${escapeFeatureHtml(course.code)} ـ ` : ''}${course.units} واحد${course.instructor ? ` ـ ${escapeFeatureHtml(course.instructor)}` : ''} ـ ${escapeFeatureHtml(sessionsText)}</span>
          ${warnings.length ? `<span class="behestan-warning">⚠️ ${escapeFeatureHtml(warnings.join('؛ '))}</span>` : ''}
        </span>
      </label>`;
  }).join('') + `
    <button class="btn-sch btn-sch-primary" style="margin-top:10px;" onclick="confirmBehestanImport()">افزودن درس‌های انتخاب‌شده به پلن فعال</button>`;
}

function confirmBehestanImport() {
  const checks = document.querySelectorAll('.behestan-preview-check:checked');
  if (checks.length === 0) return showToast('هیچ درسی انتخاب نشده است.');
  const plan = getActivePlan();
  let added = 0, skipped = 0;
  checks.forEach(check => {
    const course = behestanPreviewCourses[parseInt(check.dataset.idx, 10)];
    if (!course) return;
    const warnings = findCourseWarnings(course, plan.courses);
    const blocking = warnings.filter(w => w.startsWith('تکراری') || w.startsWith('تداخل'));
    if (blocking.length > 0) { skipped++; return; }
    plan.courses.push({
      id: 'c_' + Date.now() + '_' + added + '_' + Math.floor(Math.random() * 10000),
      name: course.name,
      code: course.code,
      instructor: course.instructor,
      examDate: '',
      units: course.units,
      color: defaultColors[plan.courses.length % defaultColors.length],
      sessions: course.sessions.map((s, i) => ({
        sessionId: 's_' + Date.now() + '_' + added + '_' + i,
        day: s.day, start: s.start, end: s.end
      }))
    });
    added++;
  });
  if (added > 0) { savePlansToStorage(); renderSchedule(); }
  showToast(skipped > 0
    ? `${added} درس اضافه شد؛ ${skipped} درس به‌خاطر تکراری یا تداخل رد شد.`
    : `${added} درس به پلن «${plan.name}» اضافه شد ✅`);
  previewBehestanImport();
}

/* ================= ۳) شبیه‌ساز معکوس معدل ================= */

/*
 * ورودی: { target, prevCredits, prevGpa, courses:[{name,units}], manualCredits, expectedGrade }
 * خروجی: { ok, error?, currentCredits, requiredAvg, verdict, perCourse:[{name,units,minGrade,status}] }
 */
function computeReverseGpa(input) {
  const target = Number(input && input.target);
  const prevCredits = Number(input && input.prevCredits) || 0;
  const prevGpa = Number(input && input.prevGpa) || 0;
  const expected = (input && input.expectedGrade !== '' && input.expectedGrade != null)
    ? Number(input.expectedGrade) : 15;
  const courses = (input && Array.isArray(input.courses))
    ? input.courses.filter(c => c && Number(c.units) > 0)
        .map(c => ({ name: c.name || 'درس', units: Number(c.units) }))
    : [];
  const manualCredits = Number(input && input.manualCredits) || 0;
  const currentCredits = courses.length > 0
    ? courses.reduce((sum, c) => sum + c.units, 0)
    : manualCredits;

  if (!Number.isFinite(target) || target <= 0 || target > 20) {
    return { ok: false, error: 'معدل هدف باید عددی بین ۰ تا ۲۰ باشد.' };
  }
  if (prevCredits < 0 || prevGpa < 0 || prevGpa > 20) {
    return { ok: false, error: 'واحدهای قبلی و معدل قبلی معتبر نیستند؛ معدل قبلی باید بین ۰ تا ۲۰ باشد.' };
  }
  if (!Number.isFinite(expected) || expected < 0 || expected > 20) {
    return { ok: false, error: 'نمره مورد انتظار بقیه درس‌ها باید بین ۰ تا ۲۰ باشد.' };
  }
  if (currentCredits <= 0) {
    return { ok: false, error: 'واحدهای این ترم مشخص نیست؛ یا درس‌های ترم را در جدول معدل وارد کن یا مجموع واحد این ترم را دستی بنویس.' };
  }

  const neededPoints = target * (prevCredits + currentCredits) - prevGpa * prevCredits;
  const requiredAvg = neededPoints / currentCredits;
  let verdict;
  if (requiredAvg <= 0) verdict = 'already-secured';
  else if (requiredAvg > 20) verdict = 'impossible';
  else if (requiredAvg >= 19) verdict = 'very-hard';
  else if (requiredAvg >= 17) verdict = 'hard';
  else verdict = 'feasible';

  const perCourse = courses.map(course => {
    const otherCredits = currentCredits - course.units;
    const minGrade = (neededPoints - expected * otherCredits) / course.units;
    let status = 'needed';
    if (minGrade <= 0) status = 'secured';
    else if (minGrade > 20) status = 'impossible';
    return { name: course.name, units: course.units, minGrade, status };
  });

  return { ok: true, currentCredits, requiredAvg, verdict, perCourse, expectedGrade: expected };
}

function getCurrentTermCoursesForReverse() {
  if (typeof gpaState === 'undefined' || !gpaState.terms || !gpaState.terms[0]) return [];
  return gpaState.terms[0].courses
    .filter(c => !c.withdrawn && c.name && c.name.trim())
    .map(c => ({ name: c.name.trim(), units: parseInt(c.units) || 1 }));
}

function prefillReverseGpa() {
  const targetEl = document.getElementById('revTargetGpa');
  if (!targetEl) return;
  const mainTarget = document.getElementById('targetGpaInput');
  if (mainTarget && mainTarget.value) targetEl.value = mainTarget.value;
  // پیش‌فرض از ترم‌های قبلی در حالت معدل کل
  if (typeof gpaState !== 'undefined' && gpaState.terms && gpaState.terms.length > 1) {
    let units = 0, points = 0;
    gpaState.terms.slice(1).forEach(term => {
      term.courses.forEach(c => {
        if (!c.withdrawn && c.grade !== '' && c.grade != null && !isNaN(c.grade)) {
          const u = parseInt(c.units) || 1;
          units += u; points += Math.min(Math.max(parseFloat(c.grade), 0), 20) * u;
        }
      });
    });
    if (units > 0) {
      const pc = document.getElementById('revPrevCredits');
      const pg = document.getElementById('revPrevGpa');
      if (pc && !pc.value) pc.value = units;
      if (pg && !pg.value) pg.value = (points / units).toFixed(2);
    }
  }
}

function runReverseGpa() {
  const resultEl = document.getElementById('reverseGpaResult');
  if (!resultEl) return;
  const val = id => { const el = document.getElementById(id); return el ? el.value : ''; };
  const result = computeReverseGpa({
    target: val('revTargetGpa'),
    prevCredits: val('revPrevCredits'),
    prevGpa: val('revPrevGpa'),
    expectedGrade: val('revExpectedGrade'),
    manualCredits: val('revManualCredits'),
    courses: getCurrentTermCoursesForReverse()
  });
  if (!result.ok) {
    resultEl.innerHTML = `<div class="updates-empty">⚠️ ${escapeFeatureHtml(result.error)}</div>`;
    return;
  }
  const verdictText = {
    'already-secured': '✅ همین حالا هم به هدف رسیدی؛ حتی با نمره‌های پایین این ترم معدلت از هدف پایین‌تر نمی‌آید.',
    'impossible': '❌ با این واحدها رسیدن به این هدف ممکن نیست؛ حتی میانگین ۲۰ هم کافی نیست. هدف را پایین‌تر بیاور یا واحد بیشتری بردار.',
    'very-hard': '🔥 شدنی است ولی خیلی سخت؛ تقریباً باید همه درس‌ها را نزدیک ۲۰ بگیری.',
    'hard': '💪 شدنی است ولی نیاز به تلاش جدی دارد.',
    'feasible': '👍 کاملاً شدنی است؛ با میانگین زیر به هدفت می‌رسی.'
  }[result.verdict];
  const rows = result.perCourse.map(c => `
    <tr>
      <td>${escapeFeatureHtml(c.name)}</td>
      <td style="text-align:center;">${c.units}</td>
      <td style="text-align:center;" dir="ltr">${c.status === 'secured' ? '0 ✓' : c.minGrade.toFixed(2)}</td>
      <td>${c.status === 'secured' ? 'تضمین‌شده' : c.status === 'impossible' ? '❌ بالای ۲۰ لازم است' : 'حداقل لازم'}</td>
    </tr>`).join('');
  resultEl.innerHTML = `
    <div class="reverse-gpa-summary">
      <div>میانگین لازم این ترم (${result.currentCredits} واحد):
        <strong dir="ltr">${result.requiredAvg <= 0 ? '0' : result.requiredAvg.toFixed(2)}</strong> از ۲۰</div>
      <p>${verdictText}</p>
    </div>
    ${rows ? `
    <p style="font-size:0.76rem; color:var(--text-muted); margin:8px 0 4px;">
      حداقل نمره هر درس، با فرض اینکه بقیه درس‌ها را ${result.expectedGrade} بگیری:
    </p>
    <div style="overflow-x:auto;"><table class="gpa-table">
      <thead><tr><th>درس</th><th style="text-align:center;">واحد</th><th style="text-align:center;">حداقل نمره</th><th>وضعیت</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>` : '<p style="font-size:0.76rem; color:var(--text-muted);">برای جدول درس‌به‌درس، اسم درس‌های این ترم را در جدول معدل بالا وارد کن.</p>'}`;
}

/* ================= ۴) وقت خالی مشترک ================= */

/*
 * schedules: آرایه‌ای از فهرست جلسات [{day,start,end}] برای هر نفر/پلن
 * options: { windowStart=8, windowEnd=18, minMinutes=60, days=[0..5] }
 * خروجی: [{ day, slots: [{start,end}] }]
 */
function computeCommonFreeTime(schedules, options) {
  const opts = options || {};
  const windowStart = opts.windowStart != null ? Number(opts.windowStart) : 8;
  const windowEnd = opts.windowEnd != null ? Number(opts.windowEnd) : 18;
  const minHours = (opts.minMinutes != null ? Number(opts.minMinutes) : 60) / 60;
  const allSessions = (Array.isArray(schedules) ? schedules : [])
    .flatMap(list => Array.isArray(list) ? list : []);
  let days = opts.days;
  if (!days) {
    days = [0, 1, 2, 3, 4, 5];
    if (allSessions.some(s => s.day === 6)) days.push(6);
  }
  return days.map(day => {
    const busy = allSessions
      .filter(s => s.day === day && s.end > windowStart && s.start < windowEnd)
      .map(s => ({ start: Math.max(s.start, windowStart), end: Math.min(s.end, windowEnd) }))
      .sort((a, b) => a.start - b.start);
    const merged = [];
    for (const slot of busy) {
      const last = merged[merged.length - 1];
      if (last && slot.start <= last.end) last.end = Math.max(last.end, slot.end);
      else merged.push({ ...slot });
    }
    const slots = [];
    let cursor = windowStart;
    for (const slot of merged) {
      if (slot.start - cursor >= minHours - 1e-9) slots.push({ start: cursor, end: slot.start });
      cursor = Math.max(cursor, slot.end);
    }
    if (windowEnd - cursor >= minHours - 1e-9) slots.push({ start: cursor, end: windowEnd });
    return { day, slots };
  });
}

function planSessions(plan) {
  return (plan && Array.isArray(plan.courses) ? plan.courses : [])
    .flatMap(c => Array.isArray(c.sessions) ? c.sessions : []);
}

function populateFreeTimePlanOptions() {
  const select = document.getElementById('freeTimePlanSelect');
  if (!select || typeof schedulePlans === 'undefined') return;
  const previous = select.value;
  select.innerHTML = '<option value="">— بدون پلن دوم —</option>' + schedulePlans
    .filter(p => p.id !== activePlanId)
    .map(p => `<option value="${escapeFeatureHtml(p.id)}">${escapeFeatureHtml(p.name)}</option>`)
    .join('');
  if ([...select.options].some(o => o.value === previous)) select.value = previous;
}

function runCommonFreeTime() {
  const container = document.getElementById('freeTimeResult');
  if (!container) return;
  const schedules = [planSessions(getActivePlan())];
  const select = document.getElementById('freeTimePlanSelect');
  if (select && select.value) {
    const other = schedulePlans.find(p => p.id === select.value);
    if (other) schedules.push(planSessions(other));
  }
  const pasteEl = document.getElementById('freeTimePasteInput');
  if (pasteEl && pasteEl.value.trim()) {
    const parsed = parseBehestanText(pasteEl.value);
    schedules.push(parsed.flatMap(c => c.sessions));
  }
  if (schedules.length < 2) {
    container.innerHTML = '<div class="updates-empty">برای مقایسه، یک پلن دیگر انتخاب کن یا برنامه نفر دوم را در کادر متن پیست کن.</div>';
    return;
  }
  const num = (id, fallback) => {
    const el = document.getElementById(id);
    const v = el ? parseFloat(normalizeFaDigits(el.value)) : NaN;
    return Number.isFinite(v) ? v : fallback;
  };
  const windowStart = num('freeTimeWindowStart', 8);
  const windowEnd = num('freeTimeWindowEnd', 18);
  const minMinutes = num('freeTimeMinMinutes', 60);
  if (windowEnd <= windowStart) {
    container.innerHTML = '<div class="updates-empty">⚠️ ساعت پایان بازه باید بعد از ساعت شروع باشد.</div>';
    return;
  }
  const result = computeCommonFreeTime(schedules, { windowStart, windowEnd, minMinutes });
  container.innerHTML = result.map(({ day, slots }) => `
    <div class="free-time-day">
      <strong>${FEATURE_DAY_NAMES[day]}</strong>
      <span>${slots.length
        ? slots.map(s => `<span class="free-time-slot" dir="ltr">${formatTime(s.start)}-${formatTime(s.end)}</span>`).join(' ')
        : '<span style="color:var(--text-muted);">وقت خالی مشترکی نیست</span>'}</span>
    </div>`).join('');
}

/* ================= ۵) اتصال اتاق تمرکز به درس‌ها ================= */

function getFocusLog() {
  try {
    const parsed = JSON.parse(localStorage.getItem(FOCUS_LOG_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) { return []; }
}

function saveFocusLog(log) {
  localStorage.setItem(FOCUS_LOG_KEY, JSON.stringify(log));
}

/* شروع هفته: شنبه */
function focusWeekStart(now) {
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  const offset = (d.getDay() + 1) % 7; // شنبه=6 -> 0
  d.setDate(d.getDate() - offset);
  return d;
}

/* خلاصه خالص لاگ تمرکز: امروز، این هفته، به تفکیک درس در هفته */
function summarizeFocusLog(log, now) {
  const ref = now ? new Date(now) : new Date();
  const todayStart = new Date(ref); todayStart.setHours(0, 0, 0, 0);
  const weekStart = focusWeekStart(ref);
  let todayMinutes = 0, weekMinutes = 0;
  const perCourse = {};
  (Array.isArray(log) ? log : []).forEach(entry => {
    if (!entry || !entry.date || !(Number(entry.minutes) > 0)) return;
    const date = new Date(entry.date);
    if (Number.isNaN(date.getTime())) return;
    const minutes = Number(entry.minutes);
    if (date >= todayStart) todayMinutes += minutes;
    if (date >= weekStart) {
      weekMinutes += minutes;
      const course = entry.course || 'بدون درس';
      perCourse[course] = (perCourse[course] || 0) + minutes;
    }
  });
  return {
    todayMinutes,
    weekMinutes,
    perCourse: Object.entries(perCourse)
      .map(([course, minutes]) => ({ course, minutes }))
      .sort((a, b) => b.minutes - a.minutes)
  };
}

function collectFocusCourseNames() {
  const names = new Set();
  if (typeof getActivePlan === 'function') {
    getActivePlan().courses.forEach(c => { if (c.name) names.add(c.name.trim()); });
  }
  if (typeof deadlinesList !== 'undefined' && Array.isArray(deadlinesList)) {
    deadlinesList.forEach(d => { if (d.course) names.add(d.course.trim()); else if (d.title) names.add(d.title.trim()); });
  }
  if (typeof universityUpdatesData !== 'undefined' && universityUpdatesData && Array.isArray(universityUpdatesData.upcoming)) {
    universityUpdatesData.upcoming.forEach(u => { if (u.course) names.add(u.course.trim()); else if (u.title) names.add(u.title.trim()); });
  }
  return [...names].filter(Boolean).sort((a, b) => a.localeCompare(b, 'fa'));
}

function populateFocusCourseOptions() {
  const select = document.getElementById('focusCourseSelect');
  if (!select) return;
  const previous = select.value;
  const names = collectFocusCourseNames();
  select.innerHTML = '<option value="">— انتخاب درس —</option>'
    + names.map(n => `<option value="${escapeFeatureHtml(n)}">${escapeFeatureHtml(n)}</option>`).join('')
    + '<option value="__custom__">✏️ درس دیگر (دستی)</option>';
  if ([...select.options].some(o => o.value === previous)) select.value = previous;
  toggleFocusCustomInput();
}

function toggleFocusCustomInput() {
  const select = document.getElementById('focusCourseSelect');
  const custom = document.getElementById('focusCourseCustom');
  if (!select || !custom) return;
  custom.style.display = select.value === '__custom__' ? '' : 'none';
}

function getSelectedFocusCourse() {
  const select = document.getElementById('focusCourseSelect');
  if (!select) return '';
  if (select.value === '__custom__') {
    const custom = document.getElementById('focusCourseCustom');
    return custom ? custom.value.trim() : '';
  }
  return select.value.trim();
}

function logFocusMinutes(course, minutes) {
  const mins = Math.round(Number(minutes));
  if (!course || !(mins > 0)) return false;
  const log = getFocusLog();
  log.push({ course, minutes: mins, date: new Date().toISOString() });
  saveFocusLog(log);
  renderFocusStats();
  return true;
}

/* هوک پایان تایمر پومودورو */
function logCompletedFocusSession(minutes) {
  const course = getSelectedFocusCourse();
  if (!course) {
    showToast('جلسه تمرکز تمام شد 🎉 (درسی انتخاب نشده بود، ثبت نشد)');
    return;
  }
  if (logFocusMinutes(course, minutes)) {
    showToast(`جلسه تمرکز «${course}» ثبت شد: ${Math.round(minutes)} دقیقه 🎉`);
  }
}

function manualLogFocusSession() {
  const course = getSelectedFocusCourse();
  const minutesEl = document.getElementById('focusManualMinutes');
  const minutes = minutesEl ? parseFloat(normalizeFaDigits(minutesEl.value)) : NaN;
  if (!course) return showToast('اول درس را انتخاب یا دستی وارد کن.');
  if (!Number.isFinite(minutes) || minutes <= 0) return showToast('مدت جلسه را به دقیقه وارد کن.');
  if (logFocusMinutes(course, minutes)) showToast(`تمرکز «${course}» ثبت شد: ${Math.round(minutes)} دقیقه ✅`);
}

function clearFocusLog() {
  if (!confirm('همه سابقه تمرکز پاک شود؟')) return;
  localStorage.removeItem(FOCUS_LOG_KEY);
  renderFocusStats();
  showToast('سابقه تمرکز پاک شد.');
}

function renderFocusStats() {
  const container = document.getElementById('focusStats');
  if (!container) return;
  const summary = summarizeFocusLog(getFocusLog(), new Date());
  const max = summary.perCourse.length ? summary.perCourse[0].minutes : 0;
  const bars = summary.perCourse.map(({ course, minutes }) => `
    <div class="focus-bar-row">
      <span class="focus-bar-label">${escapeFeatureHtml(course)}</span>
      <span class="focus-bar-track"><span class="focus-bar-fill" style="width:${max ? Math.round((minutes / max) * 100) : 0}%"></span></span>
      <span class="focus-bar-value">${minutes} دقیقه</span>
    </div>`).join('');
  container.innerHTML = `
    <div class="focus-stats-summary">
      <span>امروز: <strong>${summary.todayMinutes} دقیقه</strong></span>
      <span>این هفته (از شنبه): <strong>${summary.weekMinutes} دقیقه</strong></span>
    </div>
    ${bars || '<div class="updates-empty">هنوز جلسه تمرکزی ثبت نشده است. یک درس انتخاب کن و تایمر را شروع کن 🌱</div>'}`;
}

function initFeatures() {
  renderHomeUpcoming();
  populateFreeTimePlanOptions();
  populateFocusCourseOptions();
  renderFocusStats();
  prefillReverseGpa();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFeatures);
  } else {
    initFeatures();
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    normalizeFaDigits,
    mergeUpcomingItems,
    featureCountdown,
    parseBehestanText,
    extractSessionsFromText,
    findCourseWarnings,
    sessionsConflict,
    computeReverseGpa,
    computeCommonFreeTime,
    summarizeFocusLog,
    focusWeekStart
  };
}
