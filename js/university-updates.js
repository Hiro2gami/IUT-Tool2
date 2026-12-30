/* ------------------------------------------------------------- */
/* ماژول: آخرین تغییرات دانشگاه (داده خصوصی GitHub)              */
/* ------------------------------------------------------------- */
const UNIVERSITY_UPDATES_API_URL = 'https://api.github.com/repos/Hiro2gami/IUT-Tool2-Data/contents/updates.json?ref=main';
const UNIVERSITY_UPDATES_TOKEN_KEY = 'iut_updates_github_token_v1';
const UNIVERSITY_UPDATES_CACHE_KEY = 'iut_updates_cache_v1';
const UNIVERSITY_UPDATES_READ_KEY = 'iut_updates_read_v1';
const UNIVERSITY_UPDATES_SYSTEMS = [
  ['email', 'ایمیل دانشگاهی'],
  ['yekta', 'یکتا'],
  ['homa', 'هما'],
  ['behestan', 'بهستان']
];

let universityUpdatesData = null;
let universityUpdatesFetchedAt = null;
let universityUpdatesError = '';
let universityUpdatesLoading = false;
let universityUpdatesTokenExpiration = '';

function escapeUpdatesHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function formatUpdatesDate(value, includeTime = true) {
  if (!value) return 'نامشخص';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  if (includeTime && String(value).includes('T')) {
    options.hour = '2-digit';
    options.minute = '2-digit';
  }
  try {
    return new Intl.DateTimeFormat('fa-IR', options).format(date);
  } catch (e) {
    return date.toLocaleString('fa-IR');
  }
}

function getUniversityUpdateReadIds() {
  try {
    const parsed = JSON.parse(localStorage.getItem(UNIVERSITY_UPDATES_READ_KEY) || '[]');
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch (e) {
    return new Set();
  }
}

function saveUniversityUpdateReadIds(ids) {
  localStorage.setItem(UNIVERSITY_UPDATES_READ_KEY, JSON.stringify([...ids]));
}

function getUnreadUniversityUpdates() {
  const items = Array.isArray(universityUpdatesData?.items) ? universityUpdatesData.items : [];
  const readIds = getUniversityUpdateReadIds();
  return items.filter(item => item && item.id && !readIds.has(item.id));
}

function updateUniversityUpdatesBadgeAndHome() {
  const unread = getUnreadUniversityUpdates().length;
  const badge = document.getElementById('navUpdatesBadge');
  if (badge) {
    badge.innerText = unread;
    badge.style.display = unread > 0 ? '' : 'none';
  }

  const summary = document.getElementById('homeUpdatesSummary');
  if (!summary) return;
  const hasToken = Boolean(localStorage.getItem(UNIVERSITY_UPDATES_TOKEN_KEY));
  if (!hasToken) {
    summary.innerText = 'اتصال خصوصی هنوز فعال نشده؛ یک بار کلید فقط‌خواندنی گیت‌هاب را وارد کن تا تغییرات دانشگاه اینجا نمایش داده شود.';
  } else if (universityUpdatesLoading) {
    summary.innerText = 'در حال دریافت آخرین تغییرات دانشگاه...';
  } else if (universityUpdatesError && !universityUpdatesData) {
    summary.innerText = universityUpdatesError;
  } else if (unread > 0) {
    summary.innerText = `${unread} مورد جدید خوانده‌نشده داری. آخرین چک: ${formatUpdatesDate(universityUpdatesData?.lastCheck?.checkedAt)}`;
  } else if (universityUpdatesData) {
    const next = getNextUniversityUpcoming();
    summary.innerText = next
      ? `مورد خوانده‌نشده‌ای نیست. نزدیک‌ترین رویداد: ${next.title} ـ ${formatUpdatesDate(next.date)}`
      : `مورد خوانده‌نشده‌ای نیست. آخرین چک: ${formatUpdatesDate(universityUpdatesData?.lastCheck?.checkedAt)}`;
  } else {
    summary.innerText = 'برای دریافت آخرین تغییرات، بخش تغییرات دانشگاه را باز کن.';
  }
}

function getNextUniversityUpcoming() {
  const upcoming = Array.isArray(universityUpdatesData?.upcoming) ? universityUpdatesData.upcoming : [];
  const now = Date.now();
  return upcoming
    .filter(item => item && item.date && new Date(item.date).getTime() >= now - 86400000)
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0] || null;
}

function updatesStatusMeta(status) {
  switch (status) {
    case 'ok': return { label: 'بررسی شد', className: 'ok', icon: '✓' };
    case 'warning': return { label: 'نیازمند توجه', className: 'warning', icon: '!' };
    case 'error': return { label: 'بررسی نشد', className: 'error', icon: '×' };
    case 'skipped': return { label: 'رد شد', className: 'unknown', icon: '–' };
    default: return { label: 'نامشخص', className: 'unknown', icon: '?' };
  }
}

function renderUniversitySystems() {
  const container = document.getElementById('universitySystemsGrid');
  if (!container) return;
  const systems = universityUpdatesData?.lastCheck?.systems || {};
  container.innerHTML = UNIVERSITY_UPDATES_SYSTEMS.map(([key, fallbackLabel]) => {
    const system = systems[key] || {};
    const meta = updatesStatusMeta(system.status);
    return `
      <div class="updates-system-card">
        <div class="updates-system-head">
          <strong>${escapeUpdatesHtml(system.label || fallbackLabel)}</strong>
          <span class="updates-status ${meta.className}">${meta.icon} ${meta.label}</span>
        </div>
        <p>${escapeUpdatesHtml(system.note || 'هنوز اطلاعاتی برای این سامانه ثبت نشده است.')}</p>
      </div>`;
  }).join('');
}

function universitySourceLabel(source) {
  const found = UNIVERSITY_UPDATES_SYSTEMS.find(([key]) => key === source);
  return found ? found[1] : (source || 'دانشگاه');
}

function safeUniversityUpdateUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch (e) {
    return '';
  }
}

function renderUniversityUpdateItems() {
  const container = document.getElementById('universityUpdateItems');
  if (!container) return;
  const items = Array.isArray(universityUpdatesData?.items) ? [...universityUpdatesData.items] : [];
  items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  const readIds = getUniversityUpdateReadIds();

  if (!universityUpdatesData) {
    container.innerHTML = '<div class="updates-empty">هنوز داده‌ای دریافت نشده است.</div>';
    return;
  }
  if (items.length === 0) {
    container.innerHTML = '<div class="updates-empty">فعلاً مورد جدیدی ثبت نشده است. از چک بعدی، تغییرات مهم اینجا می‌آیند.</div>';
    return;
  }

  container.innerHTML = items.map(item => {
    const isRead = readIds.has(item.id);
    const url = safeUniversityUpdateUrl(item.url);
    return `
      <article class="updates-item-card ${isRead ? 'read' : 'unread'}">
        <div class="updates-item-main">
          <div class="updates-item-meta">
            <span>${escapeUpdatesHtml(universitySourceLabel(item.source))}</span>
            <span>${escapeUpdatesHtml(formatUpdatesDate(item.createdAt))}</span>
            ${item.importance === 'high' ? '<span class="updates-important">مهم</span>' : ''}
            ${isRead ? '<span>خوانده‌شده</span>' : '<span class="updates-new">جدید</span>'}
          </div>
          <h3>${escapeUpdatesHtml(item.title || 'تغییر جدید دانشگاه')}</h3>
          ${item.course ? `<div class="updates-course">${escapeUpdatesHtml(item.course)}</div>` : ''}
          ${item.detail ? `<p>${escapeUpdatesHtml(item.detail)}</p>` : ''}
          ${item.deadline ? `<div class="updates-deadline">مهلت: ${escapeUpdatesHtml(formatUpdatesDate(item.deadline))}</div>` : ''}
        </div>
        <div class="updates-item-actions">
          ${url ? `<a class="card-btn" href="${escapeUpdatesHtml(url)}" target="_blank" rel="noopener">باز کردن منبع</a>` : ''}
          ${!isRead ? `<button class="card-btn" data-updates-action="mark-read" data-id="${escapeUpdatesHtml(item.id)}">خواندم</button>` : ''}
        </div>
      </article>`;
  }).join('');
}

function universityCountdownText(value) {
  const target = new Date(value);
  if (Number.isNaN(target.getTime())) return '';
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const targetDay = new Date(target); targetDay.setHours(0, 0, 0, 0);
  const diffDays = Math.round((targetDay - today) / 86400000);
  if (diffDays < 0) return `${Math.abs(diffDays)} روز گذشته`;
  if (diffDays === 0) return 'امروز';
  if (diffDays === 1) return 'فردا';
  return `${diffDays} روز مانده`;
}

function deadlineDateKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function isUpcomingAlreadyInDeadlines(item) {
  if (typeof deadlinesList === 'undefined' || !Array.isArray(deadlinesList)) return false;
  const date = deadlineDateKey(item.date);
  return deadlinesList.some(d => d.title === item.title && d.date === date);
}

function renderUniversityUpcoming() {
  const container = document.getElementById('universityUpcomingItems');
  if (!container) return;
  const upcoming = Array.isArray(universityUpdatesData?.upcoming) ? [...universityUpdatesData.upcoming] : [];
  upcoming.sort((a, b) => new Date(a.date) - new Date(b.date));

  if (!universityUpdatesData) {
    container.innerHTML = '<div class="updates-empty">بعد از اتصال، امتحان‌ها و مهلت‌های پیش‌رو اینجا نمایش داده می‌شوند.</div>';
    return;
  }
  if (upcoming.length === 0) {
    container.innerHTML = '<div class="updates-empty">رویداد پیش‌رویی ثبت نشده است.</div>';
    return;
  }

  container.innerHTML = upcoming.map(item => {
    const alreadyAdded = isUpcomingAlreadyInDeadlines(item);
    return `
      <article class="updates-upcoming-card">
        <div>
          <div class="updates-item-meta">
            <span>${escapeUpdatesHtml(item.type || 'رویداد')}</span>
            <span>${escapeUpdatesHtml(universityCountdownText(item.date))}</span>
          </div>
          <h3>${escapeUpdatesHtml(item.title || 'رویداد دانشگاهی')}</h3>
          <div class="updates-course">${escapeUpdatesHtml(item.course || 'عمومی')} ـ ${escapeUpdatesHtml(formatUpdatesDate(item.date))}</div>
          ${item.detail ? `<p>${escapeUpdatesHtml(item.detail)}</p>` : ''}
        </div>
        <button class="card-btn" data-updates-action="add-deadline" data-id="${escapeUpdatesHtml(item.id)}" ${alreadyAdded ? 'disabled' : ''}>
          ${alreadyAdded ? 'در ددلاین‌ها هست' : '+ افزودن به ددلاین‌ها'}
        </button>
      </article>`;
  }).join('');
}

function renderUniversityUpdates() {
  const hasToken = Boolean(localStorage.getItem(UNIVERSITY_UPDATES_TOKEN_KEY));
  const connectPanel = document.getElementById('universityUpdatesConnectPanel');
  const connectedPanel = document.getElementById('universityUpdatesConnectedPanel');
  const status = document.getElementById('universityUpdatesStatus');
  const lastCheck = document.getElementById('universityUpdatesLastCheck');

  if (connectPanel) connectPanel.style.display = hasToken ? 'none' : '';
  if (connectedPanel) connectedPanel.style.display = hasToken ? '' : 'none';

  if (status) {
    if (universityUpdatesLoading) status.innerText = 'در حال دریافت از ریپوی خصوصی...';
    else if (universityUpdatesError) status.innerText = universityUpdatesError;
    else if (hasToken && universityUpdatesData) status.innerText = 'متصل است و آخرین داده دریافت‌شده نمایش داده می‌شود.';
    else if (hasToken) status.innerText = 'کلید ذخیره شده؛ برای دریافت داده روی «تازه‌سازی» بزن.';
    else status.innerText = 'هنوز به ریپوی خصوصی وصل نشده‌ای.';
  }

  if (lastCheck) {
    const checkedAt = universityUpdatesData?.lastCheck?.checkedAt;
    const updatedAt = universityUpdatesData?.updatedAt;
    const expiration = universityUpdatesTokenExpiration
      ? ` ـ انقضای کلید: ${formatUpdatesDate(universityUpdatesTokenExpiration)}`
      : '';
    lastCheck.innerText = universityUpdatesData
      ? `آخرین چک دانشگاه: ${formatUpdatesDate(checkedAt)} ـ آخرین به‌روزرسانی داده: ${formatUpdatesDate(updatedAt)}${expiration}`
      : 'آخرین چک دانشگاه هنوز دریافت نشده است.';
  }

  renderUniversitySystems();
  renderUniversityUpdateItems();
  renderUniversityUpcoming();
  updateUniversityUpdatesBadgeAndHome();
  if (typeof renderHomeUpcoming === 'function') renderHomeUpcoming();
  if (typeof populateFocusCourseOptions === 'function') populateFocusCourseOptions();
}

function loadCachedUniversityUpdates() {
  try {
    const cached = JSON.parse(localStorage.getItem(UNIVERSITY_UPDATES_CACHE_KEY) || 'null');
    if (cached && cached.data) {
      universityUpdatesData = cached.data;
      universityUpdatesFetchedAt = cached.fetchedAt || null;
    }
  } catch (e) {}
}

async function refreshUniversityUpdates(showResultToast = false) {
  const token = localStorage.getItem(UNIVERSITY_UPDATES_TOKEN_KEY);
  if (!token) {
    universityUpdatesError = 'اول کلید فقط‌خواندنی ریپوی خصوصی را وارد کن.';
    renderUniversityUpdates();
    return false;
  }
  if (universityUpdatesLoading) return false;

  universityUpdatesLoading = true;
  universityUpdatesError = '';
  renderUniversityUpdates();

  try {
    const response = await fetch(UNIVERSITY_UPDATES_API_URL, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Accept': 'application/vnd.github.raw+json',
        'Authorization': `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28'
      }
    });
    universityUpdatesTokenExpiration = response.headers.get('github-authentication-token-expiration') || '';

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error('کلید گیت‌هاب معتبر نیست، منقضی شده یا به ریپوی خصوصی دسترسی ندارد.');
      }
      if (response.status === 404) {
        throw new Error('ریپوی خصوصی یا فایل updates.json با این کلید پیدا نشد؛ محدوده دسترسی کلید را بررسی کن.');
      }
      throw new Error(`دریافت داده از گیت‌هاب ناموفق بود (کد ${response.status}).`);
    }

    const data = await response.json();
    if (!data || typeof data !== 'object') throw new Error('فایل آپدیت‌ها قالب معتبری ندارد.');
    universityUpdatesData = data;
    universityUpdatesFetchedAt = new Date().toISOString();
    localStorage.setItem(UNIVERSITY_UPDATES_CACHE_KEY, JSON.stringify({
      fetchedAt: universityUpdatesFetchedAt,
      data
    }));
    if (showResultToast) showToast('آخرین تغییرات دانشگاه دریافت شد 🔔');
    return true;
  } catch (error) {
    universityUpdatesError = error instanceof TypeError
      ? 'ارتباط با گیت‌هاب برقرار نشد؛ اینترنت یا فیلترینگ را بررسی کن.'
      : (error.message || 'دریافت تغییرات دانشگاه ناموفق بود.');
    if (showResultToast) showToast(universityUpdatesError);
    return false;
  } finally {
    universityUpdatesLoading = false;
    renderUniversityUpdates();
  }
}

async function saveUniversityUpdatesToken() {
  const input = document.getElementById('universityUpdatesTokenInput');
  const token = input ? input.value.trim() : '';
  if (!token) {
    showToast('کلید فقط‌خواندنی گیت‌هاب را وارد کن.');
    return;
  }
  localStorage.setItem(UNIVERSITY_UPDATES_TOKEN_KEY, token);
  if (input) input.value = '';
  universityUpdatesError = '';
  renderUniversityUpdates();
  const ok = await refreshUniversityUpdates(false);
  showToast(ok ? 'اتصال خصوصی فعال شد ✅' : universityUpdatesError);
}

function disconnectUniversityUpdates() {
  localStorage.removeItem(UNIVERSITY_UPDATES_TOKEN_KEY);
  localStorage.removeItem(UNIVERSITY_UPDATES_CACHE_KEY);
  universityUpdatesData = null;
  universityUpdatesFetchedAt = null;
  universityUpdatesError = '';
  universityUpdatesTokenExpiration = '';
  renderUniversityUpdates();
  showToast('اتصال خصوصی و داده ذخیره‌شده این مرورگر حذف شد.');
}

function markUniversityUpdateRead(id) {
  const readIds = getUniversityUpdateReadIds();
  readIds.add(id);
  saveUniversityUpdateReadIds(readIds);
  renderUniversityUpdates();
}

function markAllUniversityUpdatesRead() {
  const items = Array.isArray(universityUpdatesData?.items) ? universityUpdatesData.items : [];
  const readIds = getUniversityUpdateReadIds();
  items.forEach(item => { if (item && item.id) readIds.add(item.id); });
  saveUniversityUpdateReadIds(readIds);
  renderUniversityUpdates();
  showToast('همه تغییرات خوانده‌شده علامت خوردند.');
}

function addUniversityUpcomingToDeadlines(id) {
  const upcoming = Array.isArray(universityUpdatesData?.upcoming) ? universityUpdatesData.upcoming : [];
  const item = upcoming.find(entry => entry && entry.id === id);
  if (!item || typeof deadlinesList === 'undefined') return;
  if (isUpcomingAlreadyInDeadlines(item)) {
    showToast('این مورد از قبل در ددلاین‌ها هست.');
    return;
  }
  deadlinesList.push({
    title: item.title,
    course: item.course || 'عمومی',
    type: item.type || 'مهلت',
    date: deadlineDateKey(item.date)
  });
  localStorage.setItem('iut_deadlines_v1', JSON.stringify(deadlinesList));
  if (typeof renderDeadlines === 'function') renderDeadlines();
  renderUniversityUpdates();
  showToast('به ددلاین‌ها اضافه شد ⏳');
}

let universityUpdatesInitialized = false;

function initUniversityUpdates() {
  if (universityUpdatesInitialized) return;
  universityUpdatesInitialized = true;
  loadCachedUniversityUpdates();
  const section = document.getElementById('university-updates');
  if (section && !section.dataset.updatesBound) {
    section.dataset.updatesBound = 'true';
    section.addEventListener('click', event => {
      const button = event.target.closest('[data-updates-action]');
      if (!button || button.disabled) return;
      const action = button.dataset.updatesAction;
      const id = button.dataset.id;
      if (action === 'mark-read') markUniversityUpdateRead(id);
      else if (action === 'add-deadline') addUniversityUpcomingToDeadlines(id);
    });
  }
  renderUniversityUpdates();
  if (localStorage.getItem(UNIVERSITY_UPDATES_TOKEN_KEY)) {
    refreshUniversityUpdates(false);
  }
}

// Self-initialize so the section's buttons work even if another script
// (e.g. a cached dashboard.js) does not call initUniversityUpdates().
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initUniversityUpdates);
} else {
  initUniversityUpdates();
}
