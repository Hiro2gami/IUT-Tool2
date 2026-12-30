    /* ------------------------------------------------------------- */
    /* ماژول ۴: چارت درسی تعاملی و پیشرفت فارغ‌التحصیلی */
    /* ------------------------------------------------------------- */
    let degreeConfig = JSON.parse(localStorage.getItem('iut_degree_chart_v1') || '{"totalTarget":140,"courses":[]}');
    const categoryCaps = { 'عمومی': 22, 'پایه': 24, 'اصلی': 48, 'تخصصی': 34, 'آزمایشگاه': 12 };

    function saveDegreeConfig() {
      degreeConfig.totalTarget = parseInt(document.getElementById('degTotalTarget').value) || 140;
      localStorage.setItem('iut_degree_chart_v1', JSON.stringify(degreeConfig));
      renderDegreeChart();
      updateHomeDashboardStats();
    }

    function computePassedUnitsByCategory() {
      const passedByCat = { 'عمومی': 0, 'پایه': 0, 'اصلی': 0, 'تخصصی': 0, 'آزمایشگاه': 0 };
      const seenNames = new Set();

      gpaState.terms.forEach(t => {
        t.courses.forEach(c => {
          if (!c.withdrawn && c.grade !== '' && parseFloat(c.grade) >= 10) {
            const cat = c.category || 'اصلی';
            const u = parseInt(c.units) || 0;
            passedByCat[cat] = (passedByCat[cat] || 0) + u;
            if (c.name.trim()) seenNames.add(c.name.trim());
          }
        });
      });

      degreeConfig.courses.forEach(c => {
        if (c.status === 'passed' && !seenNames.has(c.name.trim())) {
          passedByCat[c.cat] = (passedByCat[c.cat] || 0) + (parseInt(c.units) || 0);
        }
      });
      return passedByCat;
    }

    function renderDegreeChart() {
      document.getElementById('degTotalTarget').value = degreeConfig.totalTarget || 140;
      const byCat = computePassedUnitsByCategory();
      const totalPassed = Object.values(byCat).reduce((a, b) => a + b, 0);
      const totalTarget = degreeConfig.totalTarget || 140;
      const pct = Math.min(100, Math.round((totalPassed / totalTarget) * 100));

      document.getElementById('degOverallPct').innerText = `${pct}%`;
      document.getElementById('degOverallBar').style.width = `${pct}%`;
      document.getElementById('degSummarySub').innerText = `${totalPassed} واحد پاس‌شده از ${totalTarget} واحد (${Math.max(0, totalTarget - totalPassed)} واحد باقی‌مانده)`;

      const catGrid = document.getElementById('degreeCategoriesGrid');
      catGrid.innerHTML = Object.keys(categoryCaps).map(cat => {
        const passed = byCat[cat] || 0;
        const cap = categoryCaps[cat];
        const cPct = Math.min(100, Math.round((passed / cap) * 100));
        return `
          <div class="cat-box">
            <div style="display:flex; justify-content:space-between; font-size:0.82rem; font-weight:700;">
              <span>دروس ${cat}</span>
              <span style="color:var(--accent);" dir="ltr">${passed} / ${cap} U</span>
            </div>
            <div class="gpa-progress-track"><div class="gpa-progress-bar" style="width:${cPct}%;"></div></div>
          </div>
        `;
      }).join('');

      const listEl = document.getElementById('chartCoursesList');
      if (degreeConfig.courses.length === 0) {
        listEl.innerHTML = `<div style="font-size:0.78rem; color:var(--text-muted); text-align:center; padding:12px;">واحدهای پاس‌شده جدول معدل به صورت خودکار لحاظ شده‌اند. برای ثبت پیش‌نیازها یا دروس آتی از فرم بالا استفاده کنید.</div>`;
      } else {
        listEl.innerHTML = degreeConfig.courses.map((c, idx) => `
          <div class="course-item">
            <div class="course-item-info">
              <strong>${c.name} (${c.units} واحد - ${c.cat})</strong>
              <span>پیش‌نیاز: ${c.prereq || 'ندارد'} | وضعیت: ${c.status === 'passed' ? 'پاس‌شده ✅' : (c.status === 'current' ? 'در حال اخذ 🔄' : 'باقی‌مانده ⏳')}</span>
            </div>
            <button class="btn-icon btn-delete" onclick="deleteChartCourse(${idx})">✕</button>
          </div>
        `).join('');
      }
    }

    function addChartCourse() {
      const name = document.getElementById('chCourseName').value.trim();
      const units = parseInt(document.getElementById('chCourseUnits').value) || 3;
      const cat = document.getElementById('chCourseCat').value;
      const prereq = document.getElementById('chCoursePrereq').value.trim();
      const status = document.getElementById('chCourseStatus').value;
      if (!name) return showToast('نام درس را وارد کنید.');
      degreeConfig.courses.push({ name, units, cat, prereq, status });
      document.getElementById('chCourseName').value = '';
      document.getElementById('chCoursePrereq').value = '';
      saveDegreeConfig();
    }
    function deleteChartCourse(idx) { degreeConfig.courses.splice(idx, 1); saveDegreeConfig(); }

