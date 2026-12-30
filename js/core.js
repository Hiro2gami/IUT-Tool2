let toastTimeout = null;
    function showToast(msg) {
      const toast = document.getElementById('toast');
      if (!toast) return;
      toast.innerText = msg;
      toast.classList.add('show');
      if (toastTimeout) clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => toast.classList.remove('show'), 3600);
    }

    function toggleSidebar() {
      const sidebar = document.getElementById('sidebar');
      const toggleBtn = document.getElementById('menuToggleBtn');
      sidebar.classList.toggle('hidden');
      toggleBtn.classList.toggle('closed');
    }

    function switchTool(toolId, element) {
      document.querySelectorAll('.tool-section').forEach(sec => sec.classList.remove('active'));
      document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));

      const targetSection = document.getElementById(toolId);
      if (targetSection) targetSection.classList.add('active');
      if (element) {
        element.classList.add('active');
        const spanText = element.querySelector('span') ? element.querySelector('span').innerText : element.innerText;
        document.getElementById('headerTitle').innerText = spanText.replace(/^[^\s]+\s/, '');
      }

      if (window.innerWidth <= 860) {
        const sidebar = document.getElementById('sidebar');
        const toggleBtn = document.getElementById('menuToggleBtn');
        if (!sidebar.classList.contains('hidden')) {
          sidebar.classList.add('hidden');
          toggleBtn.classList.add('closed');
        }
      }

      if (toolId === 'curriculum') { renderPlanTabs(); renderSchedule(); if (typeof populateFreeTimePlanOptions === 'function') populateFreeTimePlanOptions(); }
      else if (toolId === 'gpa-calc') { renderGpaTerms(); if (typeof prefillReverseGpa === 'function') prefillReverseGpa(); }
      else if (toolId === 'degree-chart') { renderDegreeChart(); }
      else if (toolId === 'deadlines') { renderDeadlines(); }
      else if (toolId === 'professors') { renderProfessors(); generateOfficialEmail(); }
      else if (toolId === 'eng-tools') { populateConverterUnits(); renderCheatSheet(); }
      else if (toolId === 'quick-notes') { initLounge(); }
      else if (toolId === 'university-updates') { renderUniversityUpdates(); }
      else if (toolId === 'home') { updateHomeDashboardStats(); checkDiningAlert(); if (typeof renderHomeUpcoming === 'function') renderHomeUpcoming(); }
    }

    function updateLiveHeaderClock() {
      const now = new Date();
      const el = document.getElementById('headerLiveClock');
      if (el) el.innerText = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;

      const dateEl = document.getElementById('headerPersianDate');
      if (dateEl && !dateEl.dataset.initialized) {
        try {
          dateEl.innerText = `📅 ${new Intl.DateTimeFormat('fa-IR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now)}`;
          dateEl.dataset.initialized = 'true';
        } catch (e) {}
      }
    }
    setInterval(updateLiveHeaderClock, 1000);
    updateLiveHeaderClock();

    /* یادآور هوشمند رزرو غذا (سه‌شنبه = 2، چهارشنبه = 3 در جاوااسکریپت) */
    function checkDiningAlert() {
      const banner = document.getElementById('diningAlertBanner');
      const title = document.getElementById('diningAlertTitle');
      const desc = document.getElementById('diningAlertDesc');
      if (!banner) return;
      const day = new Date().getDay();
      if (day === 2 || day === 3) {
        banner.classList.add('urgent');
        title.innerText = '⚠️ هشدار مهم: رزرو غذای هفته بعد در سامانه ستاره فراموش نشه!';
        desc.innerText = 'امروز روز رزرو تغذیه دانشگاه صنعتی اصفهان است؛ قبل از بسته شدن اتوماسیون ستاره اقدام کنید.';
      } else {
        banner.classList.remove('urgent');
      }
    }

