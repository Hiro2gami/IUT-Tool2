    /* ------------------------------------------------------------- */
    /* ماژول ۵: ردیاب تمرین‌ها، کوئیزها و تحویل گزارش‌کار */
    /* ------------------------------------------------------------- */
    let deadlinesList = JSON.parse(localStorage.getItem('iut_deadlines_v1') || '[]');

    function renderDeadlines() {
      const container = document.getElementById('deadlinesContainer');
      if (!container) return;
      deadlinesList.sort((a, b) => new Date(a.date) - new Date(b.date));

      if (deadlinesList.length === 0) {
        container.innerHTML = `<div class="card" style="text-align:center; color:var(--text-muted); font-size:0.82rem;">هیچ ددلاین یا تحویل گزارش‌کاری ثبت نشده است.</div>`;
        updateHomeDashboardStats();
        if (typeof renderHomeUpcoming === 'function') renderHomeUpcoming();
        return;
      }

      const today = new Date(); today.setHours(0,0,0,0);
      container.innerHTML = deadlinesList.map((d, idx) => {
        const target = new Date(d.date); target.setHours(0,0,0,0);
        const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
        let badgeText = '', badgeBg = '', badgeColor = '';
        if (diffDays < 0) { badgeText = `${Math.abs(diffDays)} روز گذشته`; badgeBg = 'rgba(148,163,184,0.15)'; badgeColor = '#94a3b8'; }
        else if (diffDays === 0) { badgeText = '🔥 تحویل امروز!'; badgeBg = 'rgba(244,63,94,0.2)'; badgeColor = '#f43f5e'; }
        else if (diffDays <= 2) { badgeText = `⚡ ${diffDays} روز مانده`; badgeBg = 'rgba(251,191,36,0.2)'; badgeColor = '#fbbf24'; }
        else { badgeText = `⏳ ${diffDays} روز مانده`; badgeBg = 'rgba(56,189,248,0.15)'; badgeColor = '#38bdf8'; }

        return `
          <div class="deadline-card">
            <div>
              <strong style="font-size:0.88rem; color:#fff;">[${d.type}] ${d.title}</strong>
              <span style="display:block; font-size:0.75rem; color:var(--text-muted); margin-top:3px;">درس: ${d.course || 'عمومی'} | موعد: ${d.date}</span>
            </div>
            <div style="display:flex; align-items:center; gap:10px;">
              <span class="countdown-badge" style="background:${badgeBg}; color:${badgeColor}; border:1px solid ${badgeColor};">${badgeText}</span>
              <button class="btn-icon btn-delete" onclick="deleteDeadlineItem(${idx})">✕</button>
            </div>
          </div>
        `;
      }).join('');
      updateHomeDashboardStats();
      if (typeof renderHomeUpcoming === 'function') renderHomeUpcoming();
    }

    function addDeadlineItem() {
      const title = document.getElementById('dlTitle').value.trim();
      const course = document.getElementById('dlCourse').value.trim();
      const type = document.getElementById('dlType').value;
      const date = document.getElementById('dlDate').value;
      if (!title || !date) return showToast('عنوان و تاریخ تحویل را مشخص کنید.');
      deadlinesList.push({ title, course, type, date });
      document.getElementById('dlTitle').value = '';
      localStorage.setItem('iut_deadlines_v1', JSON.stringify(deadlinesList));
      renderDeadlines();
      showToast('ددلاین جدید با شمارشگر معکوس ثبت شد ⏳');
    }
    function deleteDeadlineItem(idx) {
      deadlinesList.splice(idx, 1);
      localStorage.setItem('iut_deadlines_v1', JSON.stringify(deadlinesList));
      renderDeadlines();
    }

