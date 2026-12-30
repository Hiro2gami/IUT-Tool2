    /* ------------------------------------------------------------- */
    /* ماژول محاسبه‌گر معدل + شبیه‌ساز حذف اضطراری (W) و نمودار روند */
    /* ------------------------------------------------------------- */
    let gpaState = {
      mode: 'term',
      terms: [
        { id: 1, name: 'ترم اول', courses: [{ id: 101, name: '', units: 3, grade: '', category: 'اصلی', withdrawn: false, retake: false }] },
        { id: 2, name: 'ترم دوم', courses: [{ id: 201, name: '', units: 3, grade: '', category: 'اصلی', withdrawn: false, retake: false }] }
      ]
    };

    function initGpaData() {
      const saved = localStorage.getItem('academic_assistant_state_v6');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          gpaState.mode = parsed.mode || 'term';
          document.getElementById('targetGpaInput').value = parsed.targetGpa || 17.0;
          if (parsed.terms && parsed.terms.length > 0) gpaState.terms = parsed.terms;
        } catch(e) {}
      }
      syncGpaModeUi();
      renderGpaTerms();
    }

    function saveGpaState() {
      const targetGpa = parseFloat(document.getElementById('targetGpaInput').value) || 17.0;
      localStorage.setItem('academic_assistant_state_v6', JSON.stringify({
        mode: gpaState.mode,
        targetGpa: targetGpa,
        terms: gpaState.terms
      }));
      updateHomeDashboardStats();
    }

    function switchGpaMode(mode) {
      if (gpaState.mode === mode) return;
      gpaState.mode = mode;
      syncGpaModeUi();
      renderGpaTerms();
      saveGpaState();
    }

    function syncGpaModeUi() {
      const btnTerm = document.getElementById('btnGpaTerm');
      const btnCgpa = document.getElementById('btnGpaCgpa');
      const countBox = document.getElementById('cgpaCountBox');
      if (gpaState.mode === 'term') {
        btnTerm.classList.add('active'); btnCgpa.classList.remove('active'); countBox.style.display = 'none';
      } else {
        btnCgpa.classList.add('active'); btnTerm.classList.remove('active'); countBox.style.display = 'flex';
        document.getElementById('gpaTermsCount').value = gpaState.terms.length;
      }
    }

    function generateGpaTermsFromCount() {
      const count = Math.min(Math.max(parseInt(document.getElementById('gpaTermsCount').value) || 1, 1), 12);
      document.getElementById('gpaTermsCount').value = count;
      const newTerms = [];
      for (let i = 1; i <= count; i++) {
        if (gpaState.terms[i-1]) newTerms.push(gpaState.terms[i-1]);
        else newTerms.push({ id: i, name: `ترم ${i}`, courses: [{ id: Date.now() + i, name: '', units: 3, grade: '', category: 'اصلی', withdrawn: false, retake: false }] });
      }
      gpaState.terms = newTerms;
      renderGpaTerms();
      saveGpaState();
    }

    function changeTableUnit(tIdx, cIdx, delta) {
      let currentVal = parseInt(gpaState.terms[tIdx].courses[cIdx].units) || 1;
      let newVal = Math.min(Math.max(currentVal + delta, 1), 6);
      gpaState.terms[tIdx].courses[cIdx].units = newVal;
      renderGpaTerms();
      saveGpaState();
    }

    function toggleCourseSimFlag(tIdx, cIdx, flag) {
      const c = gpaState.terms[tIdx].courses[cIdx];
      c[flag] = !c[flag];
      if (flag === 'withdrawn' && c.withdrawn) c.retake = false;
      if (flag === 'retake' && c.retake) c.withdrawn = false;
      renderGpaTerms();
      saveGpaState();
      calculateGpaReport(true);
    }

    function computeSingleTermStats(term) {
      let u = 0, pts = 0;
      term.courses.forEach(c => {
        if (c.withdrawn) return;
        const units = parseInt(c.units) || 1;
        if (c.grade !== '' && c.grade !== null && !isNaN(c.grade)) {
          const g = Math.min(Math.max(parseFloat(c.grade), 0), 20);
          u += units;
          pts += g * units;
        }
      });
      return { units: u, gpa: u > 0 ? (pts / u).toFixed(2) : '--', rawGpa: u > 0 ? (pts / u) : null };
    }

    function renderGpaTerms() {
      const container = document.getElementById('gpaTermsContainer');
      if (!container) return;
      container.innerHTML = '';

      const termsToRender = gpaState.mode === 'term' ? [gpaState.terms[0]] : gpaState.terms;

      termsToRender.forEach((term, tIdx) => {
        const card = document.createElement('div');
        card.className = 'gpa-term-card';
        const tStats = computeSingleTermStats(term);

        let moveBtns = '';
        if (gpaState.mode === 'cgpa') {
          moveBtns = `
            <div class="term-reorder-group" dir="ltr">
              ${tIdx > 0 ? `<button type="button" class="btn-term-move" onclick="moveGpaTerm(${tIdx}, -1)" title="بالا">▲</button>` : ''}
              ${tIdx < termsToRender.length - 1 ? `<button type="button" class="btn-term-move" onclick="moveGpaTerm(${tIdx}, 1)" title="پایین">▼</button>` : ''}
            </div>
          `;
        }

        let html = `
          <div class="gpa-term-header">
            <input type="text" value="${term.name}" oninput="updateGpaTermName(${tIdx}, this.value)" class="gpa-term-title-input">
            <div style="display: flex; align-items: center; gap: 8px;">
              ${moveBtns}
              <span id="termLiveBadge_${tIdx}" style="font-size: 0.72rem; color: var(--text-muted); background: #080c14; border: 1px solid var(--border-color); padding: 2px 8px; border-radius: 5px;">معدل ترم: <strong style="color:var(--accent);" dir="ltr">${tStats.gpa}</strong> (${tStats.units} واحد)</span>
            </div>
          </div>
          <div style="overflow-x: auto;">
            <table class="gpa-table">
              <thead>
                <tr>
                  <th style="width: 32%;">نام درس</th>
                  <th style="width: 18%;">نوع درس</th>
                  <th style="width: 16%; text-align: center;">واحد</th>
                  <th style="width: 16%; text-align: center;">نمره</th>
                  <th style="width: 12%; text-align: center;">شبیه‌ساز</th>
                  <th style="width: 6%; text-align: center;">حذف</th>
                </tr>
              </thead>
              <tbody>
        `;

        term.courses.forEach((c, cIdx) => {
          const cat = c.category || 'اصلی';
          html += `
            <tr class="${c.withdrawn ? 'withdrawn-row' : ''}">
              <td><input type="text" value="${c.name}" placeholder="نام درس..." oninput="updateGpaCourse(${tIdx}, ${cIdx}, 'name', this.value)"></td>
              <td>
                <select onchange="updateGpaCourse(${tIdx}, ${cIdx}, 'category', this.value)">
                  <option value="عمومی" ${cat==='عمومی'?'selected':''}>عمومی</option>
                  <option value="پایه" ${cat==='پایه'?'selected':''}>پایه</option>
                  <option value="اصلی" ${cat==='اصلی'?'selected':''}>اصلی</option>
                  <option value="تخصصی" ${cat==='تخصصی'?'selected':''}>تخصصی</option>
                  <option value="آزمایشگاه" ${cat==='آزمایشگاه'?'selected':''}>آزمایشگاه</option>
                </select>
              </td>
              <td style="text-align: center;">
                <div class="table-unit-stepper">
                  <button type="button" onclick="changeTableUnit(${tIdx}, ${cIdx}, -1)">−</button>
                  <div class="table-unit-stepper-val">${c.units || 3}</div>
                  <button type="button" onclick="changeTableUnit(${tIdx}, ${cIdx}, 1)">+</button>
                </div>
              </td>
              <td style="text-align: center;">
                <input type="number" step="0.01" min="0" max="20" value="${c.grade !== '' ? c.grade : ''}" placeholder="نمره" oninput="updateGpaCourse(${tIdx}, ${cIdx}, 'grade', this.value)" style="width: 72px;" dir="ltr">
              </td>
              <td style="text-align: center; white-space: nowrap;">
                <button type="button" class="sim-tag-btn ${c.withdrawn ? 'active-w' : ''}" onclick="toggleCourseSimFlag(${tIdx}, ${cIdx}, 'withdrawn')" title="شبیه‌سازی حذف اضطراری (W)">W</button>
                <button type="button" class="sim-tag-btn ${c.retake ? 'active-retake' : ''}" onclick="toggleCourseSimFlag(${tIdx}, ${cIdx}, 'retake')" title="شبیه‌سازی تکرار درس / جبران نمره">↻</button>
              </td>
              <td style="text-align: center;"><button class="btn-icon btn-delete" onclick="deleteGpaCourse(${tIdx}, ${cIdx})">✕</button></td>
            </tr>
          `;
        });

        html += `</tbody></table></div>
          <div style="padding-top: 4px;"><button class="card-btn" onclick="addGpaCourse(${tIdx})">+ افزودن درس جدید</button></div>`;
        card.innerHTML = html;
        container.appendChild(card);
      });
    }

    function updateGpaTermName(tIdx, val) { gpaState.terms[tIdx].name = val; saveGpaState(); }
    function updateGpaCourse(tIdx, cIdx, field, val) {
      if (field === 'units') gpaState.terms[tIdx].courses[cIdx].units = parseInt(val) || 1;
      else if (field === 'grade') gpaState.terms[tIdx].courses[cIdx].grade = val === '' ? '' : parseFloat(val);
      else gpaState.terms[tIdx].courses[cIdx][field] = val;
      saveGpaState();
      const badge = document.getElementById(`termLiveBadge_${tIdx}`);
      if (badge) {
        const st = computeSingleTermStats(gpaState.terms[tIdx]);
        badge.innerHTML = `معدل ترم: <strong style="color:var(--accent);" dir="ltr">${st.gpa}</strong> (${st.units} واحد)`;
      }
    }
    function addGpaCourse(tIdx) {
      gpaState.terms[tIdx].courses.push({ id: Date.now(), name: '', units: 3, grade: '', category: 'اصلی', withdrawn: false, retake: false });
      renderGpaTerms();
      saveGpaState();
    }
    function deleteGpaCourse(tIdx, cIdx) {
      gpaState.terms[tIdx].courses.splice(cIdx, 1);
      if (gpaState.terms[tIdx].courses.length === 0) {
        gpaState.terms[tIdx].courses.push({ id: Date.now(), name: '', units: 3, grade: '', category: 'اصلی', withdrawn: false, retake: false });
      }
      renderGpaTerms();
      saveGpaState();
    }
    function moveGpaTerm(tIdx, direction) {
      const targetIdx = tIdx + direction;
      if (targetIdx >= 0 && targetIdx < gpaState.terms.length) {
        const temp = gpaState.terms[tIdx];
        gpaState.terms[tIdx] = gpaState.terms[targetIdx];
        gpaState.terms[targetIdx] = temp;
        gpaState.terms.forEach((t, i) => t.id = i + 1);
        saveGpaState();
        renderGpaTerms();
      }
    }

    const sarcasticJokes = [
      "نکنه خواب موندی میانترم رو؟ 😴", "چطوری تونستی بیافتی این درسو؟ 🤦‍♂️",
      "استاد باهات لج بود یا خودت نخوندی؟ 🤨", "یه ترم دیگه مهمون این درسی! 😅"
    ];

    function renderGpaTrendSvg(termsData) {
      const chartCard = document.getElementById('gpaTrendChartCard');
      const container = document.getElementById('gpaTrendSvgContainer');
      const slopeEl = document.getElementById('gpaTrendSlopeText');
      if (!chartCard || !container) return;

      const validTerms = termsData.filter(t => t.rawGpa !== null);
      if (gpaState.mode !== 'cgpa' || validTerms.length < 2) {
        chartCard.style.display = 'none';
        return;
      }
      chartCard.style.display = 'flex';

      const diff = validTerms[validTerms.length - 1].rawGpa - validTerms[0].rawGpa;
      slopeEl.innerText = diff >= 0 ? `روند صعودی (+${diff.toFixed(2)}) 📈` : `روند نزولی (${diff.toFixed(2)}) 📉`;
      slopeEl.style.color = diff >= 0 ? 'var(--success)' : 'var(--danger)';

      const w = 310, h = 115, padX = 28, padY = 18;
      const minG = Math.max(0, Math.floor(Math.min(...validTerms.map(t => t.rawGpa)) - 1));
      const maxG = Math.min(20, Math.ceil(Math.max(...validTerms.map(t => t.rawGpa)) + 1));
      const range = Math.max(1, maxG - minG);

      const pts = validTerms.map((t, idx) => {
        const x = padX + (idx / (validTerms.length - 1)) * (w - 2 * padX);
        const y = (h - padY) - ((t.rawGpa - minG) / range) * (h - 2 * padY);
        return { x, y, label: t.name, val: t.rawGpa.toFixed(2) };
      });

      const polylinePoints = pts.map(p => `${p.x},${p.y}`).join(' ');
      const areaPoints = `${pts[0].x},${h - padY} ${polylinePoints} ${pts[pts.length - 1].x},${h - padY}`;

      let circlesHtml = pts.map(p => `
        <circle cx="${p.x}" cy="${p.y}" r="4" fill="#38bdf8" stroke="#060b16" stroke-width="2"/>
        <text x="${p.x}" y="${p.y - 7}" fill="#f1f5f9" font-size="9" font-weight="700" text-anchor="middle" font-family="Orbitron">${p.val}</text>
      `).join('');

      container.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}" width="100%" height="100%">
          <defs>
            <linearGradient id="gpaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.38"/>
              <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0"/>
            </linearGradient>
          </defs>
          <polygon points="${areaPoints}" fill="url(#gpaGrad)"/>
          <polyline fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${polylinePoints}"/>
          ${circlesHtml}
        </svg>
      `;
    }

    function calculateGpaReport(silent = false) {
      const targetGpa = parseFloat(document.getElementById('targetGpaInput').value) || 17.0;
      document.getElementById('txtTargetGpaVal').innerText = targetGpa.toFixed(2);

      let totalGradedUnits = 0, totalGradedPoints = 0, ungradedUnits = 0;
      let withdrawnUnits = 0, retakeUnits = 0;
      let allCoursesFlattened = [], failedCourses = [], termTrendList = [];
      const termsToCalculate = gpaState.mode === 'term' ? [gpaState.terms[0]] : gpaState.terms;

      termsToCalculate.forEach(term => {
        const tStat = computeSingleTermStats(term);
        termTrendList.push({ name: term.name, rawGpa: tStat.rawGpa });

        term.courses.forEach(course => {
          const units = parseInt(course.units) || 1;
          const cleanName = course.name.trim() || `درس #${course.id.toString().slice(-3)}`;
          if (course.withdrawn) {
            withdrawnUnits += units;
            return;
          }
          if (course.retake) retakeUnits += units;

          if (course.grade !== '' && course.grade !== null && !isNaN(course.grade)) {
            const grade = Math.min(Math.max(parseFloat(course.grade), 0), 20);
            totalGradedUnits += units;
            totalGradedPoints += (grade * units);
            allCoursesFlattened.push({ name: cleanName, units, grade });
            if (grade < 10) failedCourses.push(cleanName);
          } else if (course.name.trim() !== '') {
            ungradedUnits += units;
          }
        });
      });

      if (totalGradedUnits === 0) {
        if (!silent) showToast('حداقل نمره یک درس غیرحذفی را وارد کنید.');
        return;
      }

      const computedGpa = totalGradedPoints / totalGradedUnits;
      document.getElementById('gpaPlaceholder').style.display = 'none';
      document.getElementById('gpaResultBox').style.display = 'flex';
      document.getElementById('gpaComputedValue').innerText = computedGpa.toFixed(2);
      document.getElementById('gpaTotalUnitsValue').innerText = totalGradedUnits;

      const badge = document.getElementById('gpaStatusBadge');
      const confContainer = document.getElementById('gpaConfettiContainer');
      confContainer.innerHTML = '';

      if (computedGpa >= 17.0) {
        badge.innerText = computedGpa >= 18 ? "رتبه برتر آکادمیک 🌟" : "وضعیت عالی (ممتاز) 👏";
        badge.style.color = '#10b981'; badge.style.borderColor = '#10b981';
      } else if (computedGpa < 12.0) {
        badge.innerText = "هشدار مشروطی ⚠️";
        badge.style.color = '#f43f5e'; badge.style.borderColor = '#f43f5e';
      } else {
        badge.innerText = "وضعیت عادی و مناسب 👍";
        badge.style.color = '#38bdf8'; badge.style.borderColor = '#1e3a8a';
      }

      const progressBar = document.getElementById('gpaProgressBar');
      const targetRatio = Math.min((computedGpa / targetGpa) * 100, 100);
      progressBar.style.width = `${targetRatio}%`;
      document.getElementById('gpaTargetPercent').innerText = `${targetRatio.toFixed(0)}%`;
      document.getElementById('gpaScale4Value').innerText = `${((computedGpa / 20) * 4.0).toFixed(2)} / 4.0`;

      renderGpaTrendSvg(termTrendList);

      const passed = allCoursesFlattened.filter(c => c.grade >= 10);
      const failed = allCoursesFlattened.filter(c => c.grade < 10);

      let summaryHtml = `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; text-align: center;">
          <div style="background: rgba(16,185,129,0.1); border: 1px solid rgba(16,185,129,0.3); border-radius: 6px; padding: 6px;">
            <span style="font-weight: 800; color: #10b981; font-size: 0.95rem;">${passed.length} درس</span>
            <span style="display: block; font-size: 0.68rem; color: #10b981;">پاس‌شده ✅</span>
          </div>
          <div style="background: rgba(244,63,94,0.1); border: 1px solid rgba(244,63,94,0.3); border-radius: 6px; padding: 6px;">
            <span style="font-weight: 800; color: #f43f5e; font-size: 0.95rem;">${failed.length} درس</span>
            <span style="display: block; font-size: 0.68rem; color: #f43f5e;">افتاده ❌</span>
          </div>
        </div>
      `;

      if (withdrawnUnits > 0 || retakeUnits > 0) {
        summaryHtml += `
          <div style="background: rgba(168, 85, 247, 0.1); border: 1px solid rgba(168, 85, 247, 0.35); padding: 7px 10px; border-radius: 6px; margin-top: 6px; font-size: 0.74rem; color: #e9d5ff;">
            🧪 <strong>شبیه‌ساز فعال:</strong> ${withdrawnUnits > 0 ? `${withdrawnUnits} واحد حذف اضطراری (W) از مخرج معدل کنار گذاشته شد.` : ''} ${retakeUnits > 0 ? `${retakeUnits} واحد به عنوان جبران نمره لحاظ شد.` : ''}
          </div>
        `;
      }

      if (ungradedUnits > 0) {
        const neededAvg = ((targetGpa * (totalGradedUnits + ungradedUnits)) - totalGradedPoints) / ungradedUnits;
        summaryHtml += `
          <div style="background: rgba(56, 189, 248, 0.08); border: 1px solid rgba(56, 189, 248, 0.3); padding: 7px 10px; border-radius: 6px; margin-top: 6px; font-size: 0.74rem; color: #e2e8f0;">
            🎯 برای رسیدن به هدف <strong>${targetGpa}</strong>، در <strong>${ungradedUnits} واحد</strong> بدون نمره به میانگین <strong style="color:var(--warning)" dir="ltr">${neededAvg.toFixed(2)}</strong> نیاز دارید.
          </div>
        `;
      }

      document.getElementById('gpaSummaryContent').innerHTML = summaryHtml;
      updateHomeDashboardStats();

      if (!silent) {
        failedCourses.forEach((cName, idx) => {
          setTimeout(() => showToast(`${cName}: ${sarcasticJokes[idx % sarcasticJokes.length]}`), idx * 900);
        });
      }
    }

    function exportGpaPDF() {
      const element = document.getElementById('gpaExportArea');
      html2pdf().set({
        margin: 8, filename: 'IUT_Academic_Report.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#060b16' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      }).from(element).save();
    }

