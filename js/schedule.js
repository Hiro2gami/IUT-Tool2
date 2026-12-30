    /* ------------------------------------------------------------- */
    /* انتخاب واحد + کد بهستان + خروجی تقویم (.ics) */
    /* ------------------------------------------------------------- */
    const dayNames = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];
    const timeOptions = [
      { val: 7.5, label: '07:30' }, { val: 8, label: '08:00' }, { val: 8.5, label: '08:30' },
      { val: 9, label: '09:00' }, { val: 9.5, label: '09:30' }, { val: 10, label: '10:00' },
      { val: 10.5, label: '10:30' }, { val: 11, label: '11:00' }, { val: 11.5, label: '11:30' },
      { val: 12, label: '12:00' }, { val: 12.5, label: '12:30' }, { val: 13, label: '13:00' },
      { val: 13.5, label: '13:30' }, { val: 14, label: '14:00' }, { val: 14.5, label: '14:30' },
      { val: 15, label: '15:00' }, { val: 15.5, label: '15:30' }, { val: 16, label: '16:00' },
      { val: 16.5, label: '16:30' }, { val: 17, label: '17:00' }, { val: 17.5, label: '17:30' },
      { val: 18, label: '18:00' }, { val: 18.5, label: '18:30' }, { val: 19, label: '19:00' },
      { val: 19.5, label: '19:30' }, { val: 20, label: '20:00' }, { val: 20.5, label: '20:30' },
      { val: 21, label: '21:00' }, { val: 21.5, label: '21:30' }
    ];

    const defaultColors = [
      'linear-gradient(135deg, #0284c7, #0369a1)', 'linear-gradient(135deg, #7c3aed, #6d28d9)',
      'linear-gradient(135deg, #059669, #047857)', 'linear-gradient(135deg, #d97706, #b45309)',
      'linear-gradient(135deg, #db2777, #be185d)', 'linear-gradient(135deg, #4f46e5, #4338ca)'
    ];

    let rawPlans = JSON.parse(localStorage.getItem('iut_schedule_plans_v3'));
    if (!rawPlans || rawPlans.length === 0) {
      let oldCourses = JSON.parse(localStorage.getItem('courses_data_iut_v2') || '[]');
      rawPlans = [{ id: 'plan_' + Date.now(), name: 'برنامه اصلی', courses: oldCourses }];
    }
    let schedulePlans = rawPlans;
    let activePlanId = localStorage.getItem('iut_active_plan_id') || schedulePlans[0].id;

    function getActivePlan() {
      let p = schedulePlans.find(p => p.id === activePlanId);
      if (!p) { p = schedulePlans[0]; activePlanId = p.id; }
      return p;
    }

    let editingCourseId = null;
    const BASE_HOUR = 7.5;
    const HOUR_WIDTH = 80;
    let currentFormSessions = [];

    function renderSessionsBuilder() {
      const container = document.getElementById('sessionsBuilderList');
      if (!container) return;
      if (currentFormSessions.length === 0) currentFormSessions = [{ day: 0, start: 10, end: 12 }];
      let html = '';
      currentFormSessions.forEach((s, idx) => {
        const startOpt = timeOptions.find(t => t.val === s.start) || { label: formatTime(s.start) };
        const endOpt = timeOptions.find(t => t.val === s.end) || { label: formatTime(s.end) };

        let startMenuHtml = timeOptions.filter(t => t.val <= 20.5).map(t => `<div class="custom-option ${t.val === s.start ? 'selected' : ''}" onclick="selectSessionTime(${idx}, 'start', ${t.val})">${t.label}</div>`).join('');
        let endMenuHtml = timeOptions.filter(t => t.val >= 8).map(t => `<div class="custom-option ${t.val === s.end ? 'selected' : ''}" onclick="selectSessionTime(${idx}, 'end', ${t.val})">${t.label}</div>`).join('');
        let dayMenuHtml = dayNames.map((dName, dIdx) => `<div class="custom-option ${dIdx === s.day ? 'selected' : ''}" onclick="selectSessionDay(${idx}, ${dIdx})">${dName}</div>`).join('');

        html += `
          <div class="session-builder-row">
            <span style="font-size: 0.74rem; color: var(--accent); font-weight: 800;">جلسه ${idx + 1}:</span>
            <div class="custom-select-box" id="dayBox_${idx}" style="min-width: 90px;">
              <div class="custom-select-trigger" onclick="toggleDropdown('dayBox_${idx}')"><span>${dayNames[s.day]}</span><span class="arrow">▼</span></div>
              <div class="custom-options-menu">${dayMenuHtml}</div>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="font-size: 0.7rem; color: var(--text-muted);">از</span>
              <div class="custom-select-box" id="startBox_${idx}" style="min-width: 78px;">
                <div class="custom-select-trigger" onclick="toggleDropdown('startBox_${idx}')"><span dir="ltr">${startOpt.label}</span><span class="arrow">▼</span></div>
                <div class="custom-options-menu" dir="ltr">${startMenuHtml}</div>
              </div>
              <span style="font-size: 0.7rem; color: var(--text-muted);">تا</span>
              <div class="custom-select-box" id="endBox_${idx}" style="min-width: 78px;">
                <div class="custom-select-trigger" onclick="toggleDropdown('endBox_${idx}')"><span dir="ltr">${endOpt.label}</span><span class="arrow">▼</span></div>
                <div class="custom-options-menu" dir="ltr">${endMenuHtml}</div>
              </div>
            </div>
            ${currentFormSessions.length > 1 ? `<button type="button" class="btn-icon btn-delete" style="margin-right: auto;" onclick="removeSessionRow(${idx})">✕</button>` : ''}
          </div>
        `;
      });
      container.innerHTML = html;
    }

    function selectSessionDay(idx, dayVal) { currentFormSessions[idx].day = dayVal; renderSessionsBuilder(); }
    function selectSessionTime(idx, type, val) { currentFormSessions[idx][type] = val; renderSessionsBuilder(); }
    function addSessionRow() {
      let last = currentFormSessions[currentFormSessions.length - 1];
      currentFormSessions.push({ day: last ? (last.day + 2) % 6 : 0, start: last ? last.start : 10, end: last ? last.end : 12 });
      renderSessionsBuilder();
    }
    function removeSessionRow(idx) { if (currentFormSessions.length > 1) { currentFormSessions.splice(idx, 1); renderSessionsBuilder(); } }

    function renderPlanTabs() {
      const container = document.getElementById('plansManagerBar');
      if (!container) return;
      container.innerHTML = schedulePlans.map(p => `
        <div class="plan-tab ${p.id === activePlanId ? 'active' : ''}" onclick="switchPlan('${p.id}')">
          <span>${p.name}</span>
          ${schedulePlans.length > 1 ? `<span class="plan-tab-close" onclick="event.stopPropagation(); deletePlan('${p.id}')">✕</span>` : ''}
        </div>
      `).join('');
    }

    function switchPlan(id) { activePlanId = id; localStorage.setItem('iut_active_plan_id', activePlanId); cancelEditMode(); renderPlanTabs(); renderSchedule(); }
    function createNewPlan() {
      const pName = prompt('نام برنامه جدید:', `پلن جایگزین ${schedulePlans.length + 1}`);
      if (!pName || !pName.trim()) return;
      const newPlan = { id: 'plan_' + Date.now(), name: pName.trim(), courses: [] };
      schedulePlans.push(newPlan); savePlansToStorage(); switchPlan(newPlan.id);
    }
    function duplicatePlan() {
      const current = getActivePlan();
      const pName = prompt('نام پلن کپی‌شده:', current.name + ' (کپی)');
      if (!pName || !pName.trim()) return;
      const newPlan = { id: 'plan_' + Date.now(), name: pName.trim(), courses: JSON.parse(JSON.stringify(current.courses)) };
      schedulePlans.push(newPlan); savePlansToStorage(); switchPlan(newPlan.id);
    }
    function renameCurrentPlan() {
      const current = getActivePlan();
      const newName = prompt('نام جدید برنامه:', current.name);
      if (!newName || !newName.trim()) return;
      current.name = newName.trim(); savePlansToStorage(); renderPlanTabs(); renderSchedule();
    }
    function deletePlan(id) {
      if (schedulePlans.length <= 1 || !confirm('آیا از حذف این پلن اطمینان دارید؟')) return;
      schedulePlans = schedulePlans.filter(p => p.id !== id);
      if (activePlanId === id) activePlanId = schedulePlans[0].id;
      savePlansToStorage(); renderPlanTabs(); renderSchedule();
    }
    function savePlansToStorage() {
      localStorage.setItem('iut_schedule_plans_v3', JSON.stringify(schedulePlans));
      localStorage.setItem('iut_active_plan_id', activePlanId);
      updateHomeDashboardStats();
    }

    function changeUnits(delta) {
      let val = Math.min(Math.max(parseInt(document.getElementById('cUnits').value) + delta, 1), 6);
      document.getElementById('cUnits').value = val;
      document.getElementById('cUnitsVal').innerText = val;
    }

    function toggleDropdown(boxId) {
      const targetBox = document.getElementById(boxId);
      if (!targetBox) return;
      const isOpen = targetBox.classList.contains('open');
      document.querySelectorAll('.custom-select-box').forEach(b => b.classList.remove('open'));
      if (!isOpen) targetBox.classList.add('open');
    }

    function selectColor(val, label, bg, el) {
      document.getElementById('cColorTheme').value = val;
      document.getElementById('colorValText').innerHTML = `<span class="color-bullet" style="background: ${bg};"></span><span>${label}</span>`;
      el.parentElement.querySelectorAll('.custom-option').forEach(o => o.classList.remove('selected'));
      el.classList.add('selected');
      el.closest('.custom-select-box').classList.remove('open');
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.custom-select-box')) document.querySelectorAll('.custom-select-box').forEach(b => b.classList.remove('open'));
    });

    function toggleDrawer() {
      document.getElementById('advancedDrawer').classList.toggle('open');
      document.getElementById('toggleDrawerBtn').classList.toggle('open');
    }

    function handleFormSubmit() {
      const name = document.getElementById('cName').value.trim();
      const code = document.getElementById('cCode').value.trim();
      const instructor = document.getElementById('cInstructor').value.trim();
      const examDate = document.getElementById('cExamDate').value.trim();
      const units = parseInt(document.getElementById('cUnits').value) || 0;
      const colorTheme = document.getElementById('cColorTheme').value;

      if (!name) return showToast('لطفاً نام درس را وارد کنید.');
      for (const s of currentFormSessions) {
        if (s.start >= s.end) return showToast(`ساعت شروع باید پیش از پایان باشد (${dayNames[s.day]}).`);
      }

      const activeCourses = getActivePlan().courses;
      for (const session of currentFormSessions) {
        for (const c of activeCourses) {
          if (editingCourseId && c.id === editingCourseId) continue;
          for (const ex of c.sessions) {
            if (ex.day === session.day && session.start < ex.end && session.end > ex.start) {
              return showToast(`⚠️ تداخل زمانی در روز ${dayNames[session.day]} با درس "${c.name}"`);
            }
          }
        }
      }

      const assignedColor = colorTheme === 'auto' ? defaultColors[activeCourses.length % defaultColors.length] : colorTheme;
      const newSessions = currentFormSessions.map((s, idx) => ({ sessionId: 's_' + Date.now() + '_' + idx, day: s.day, start: s.start, end: s.end }));

      if (editingCourseId) {
        const idx = activeCourses.findIndex(c => c.id === editingCourseId);
        if (idx !== -1) activeCourses[idx] = { ...activeCourses[idx], name, code, instructor, examDate, units, color: colorTheme === 'auto' ? activeCourses[idx].color : assignedColor, sessions: newSessions };
        cancelEditMode();
      } else {
        activeCourses.push({ id: 'c_' + Date.now(), name, code, instructor, examDate, units, color: assignedColor, sessions: newSessions });
        resetForm();
      }
      saveAndRender();
    }

    function copyBehestanCode(code, courseName) {
      navigator.clipboard.writeText(code).then(() => {
        showToast(`کد "${code}" (${courseName}) کپی شد! آماده Paste در بهستان ⚡`);
      });
    }

    function copyAllBehestanCodes() {
      const courses = getActivePlan().courses.filter(c => c.code && c.code.trim() !== '');
      if (courses.length === 0) return showToast('هیچ کد بهستانی برای دروس این پلن ثبت نشده است.');
      const text = courses.map(c => `${c.name}: ${c.code}`).join('\n');
      navigator.clipboard.writeText(text).then(() => showToast(`لیست ${courses.length} کد درس بهستان کپی شد! 📋`));
    }

    /* تولید و دانلود فایل استاندارد تقویم گوشی (.ics) با یادآور ۱۵ دقیقه قبل */
    function exportScheduleICS() {
      const plan = getActivePlan();
      if (plan.courses.length === 0) return showToast('ابتدا حداقل یک درس در جدول ثبت کنید.');

      const rruleDays = ['SA', 'SU', 'MO', 'TU', 'WE', 'TH', 'FR'];
      const jsDayMap = [6, 0, 1, 2, 3, 4, 5]; // شنبه=6، یکشنبه=0 ...
      const now = new Date();

      let icsLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//IUT Student Suite//FA',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH'
      ];

      plan.courses.forEach(c => {
        c.sessions.forEach(s => {
          const targetJsDay = jsDayMap[s.day];
          const firstDate = new Date(now);
          const diff = (targetJsDay - now.getDay() + 7) % 7;
          firstDate.setDate(now.getDate() + diff);

          const startH = Math.floor(s.start);
          const startM = (s.start % 1 === 0.5) ? 30 : 0;
          const endH = Math.floor(s.end);
          const endM = (s.end % 1 === 0.5) ? 30 : 0;

          const pad = n => String(n).padStart(2, '0');
          const dStr = `${firstDate.getFullYear()}${pad(firstDate.getMonth()+1)}${pad(firstDate.getDate())}`;
          const dtStart = `${dStr}T${pad(startH)}${pad(startM)}00`;
          const dtEnd = `${dStr}T${pad(endH)}${pad(endM)}00`;

          icsLines.push(
            'BEGIN:VEVENT',
            `UID:${s.sessionId}@iut.ac.ir`,
            `SUMMARY:${c.name}${c.code ? ' [' + c.code + ']' : ''}`,
            `DESCRIPTION:${c.instructor ? 'استاد/مکان: ' + c.instructor + ' | ' : ''}واحد: ${c.units}`,
            `DTSTART:${dtStart}`,
            `DTEND:${dtEnd}`,
            `RRULE:FREQ=WEEKLY;BYDAY=${rruleDays[s.day]};COUNT=18`,
            'BEGIN:VALARM',
            'TRIGGER:-PT15M',
            'ACTION:DISPLAY',
            `DESCRIPTION:یادآوری کلاس ${c.name} (۱۵ دقیقه دیگر)`,
            'END:VALARM',
            'END:VEVENT'
          );
        });
      });

      icsLines.push('END:VCALENDAR');
      const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `IUT_Schedule_${plan.name.replace(/\s+/g, '_')}.ics`;
      a.click();
      showToast('فایل تقویم (.ics) دانلود شد! روی گوشی یا Google Calendar باز کنید 📅');
    }

    function startEditCourse(id) {
      const c = getActivePlan().courses.find(item => item.id === id);
      if (!c) return;
      editingCourseId = id;
      document.getElementById('cName').value = c.name;
      document.getElementById('cCode').value = c.code || '';
      document.getElementById('cInstructor').value = c.instructor || '';
      document.getElementById('cExamDate').value = c.examDate || '';
      document.getElementById('cUnits').value = c.units;
      document.getElementById('cUnitsVal').innerText = c.units;
      currentFormSessions = JSON.parse(JSON.stringify(c.sessions));
      renderSessionsBuilder();
      const btnSubmit = document.getElementById('btnSubmitCourse');
      btnSubmit.innerText = '💾 ذخیره تغییرات';
      btnSubmit.className = 'btn-sch btn-sch-warning';
      document.getElementById('btnCancelEdit').style.display = 'inline-flex';
    }

    function cancelEditMode() {
      editingCourseId = null; resetForm();
      const btnSubmit = document.getElementById('btnSubmitCourse');
      btnSubmit.innerText = '+ ثبت در جدول';
      btnSubmit.className = 'btn-sch btn-sch-primary';
      document.getElementById('btnCancelEdit').style.display = 'none';
    }

    function resetForm() {
      document.getElementById('cName').value = '';
      document.getElementById('cCode').value = '';
      document.getElementById('cInstructor').value = '';
      document.getElementById('cExamDate').value = '';
      currentFormSessions = [{ day: 0, start: 10, end: 12 }];
      renderSessionsBuilder();
    }

    function deleteCourse(id) {
      const plan = getActivePlan();
      plan.courses = plan.courses.filter(c => c.id !== id);
      if (editingCourseId === id) cancelEditMode();
      saveAndRender();
    }

    function saveAndRender() { savePlansToStorage(); renderSchedule(); }
    function formatTime(val) { const h = Math.floor(val); const m = (val % 1 === 0.5) ? '30' : '00'; return `${h < 10 ? '0' + h : h}:${m}`; }

    function renderSchedule() {
      const plan = getActivePlan();
      document.getElementById('capturePlanName').innerText = plan.name;
      for (let i = 0; i < 7; i++) { const r = document.getElementById(`row-${i}`); if (r) r.innerHTML = ''; }
      const listContainer = document.getElementById('coursesList');
      if (listContainer) listContainer.innerHTML = '';

      let totalUnits = 0;
      plan.courses.forEach(c => {
        totalUnits += c.units;
        c.sessions.forEach(session => {
          const right = (session.start - BASE_HOUR) * HOUR_WIDTH;
          const width = (session.end - session.start) * HOUR_WIDTH;
          const row = document.getElementById(`row-${session.day}`);
          if (!row) return;

          const card = document.createElement('div');
          card.className = 'event-card';
          card.style.right = `${right + 2}px`;
          card.style.width = `${width - 4}px`;
          card.style.background = c.color;
          card.setAttribute('data-id', c.id);
          card.setAttribute('data-session-id', session.sessionId);
          card.innerHTML = `
            <div>
              <div class="event-title">${c.name}</div>
              ${c.code ? `<div class="event-instructor" dir="ltr">${c.code}</div>` : (c.instructor ? `<div class="event-instructor">${c.instructor}</div>` : '')}
            </div>
            <div class="event-footer">
              <span class="event-time-span">${formatTime(session.start)}-${formatTime(session.end)}</span>
              <span>${c.units}U</span>
            </div>
          `;
          card.addEventListener('mousedown', initDrag);
          card.addEventListener('dblclick', () => startEditCourse(c.id));
          row.appendChild(card);
        });

        if (listContainer) {
          const item = document.createElement('div');
          item.className = 'course-item';
          const scheduleDetails = c.sessions.map(s => `${dayNames[s.day]} (${formatTime(s.start)}-${formatTime(s.end)})`).join(' ، ');
          item.innerHTML = `
            <div class="course-item-info">
              <strong>${c.name} (${c.units} واحد)</strong>
              <span>${scheduleDetails}</span>
              ${c.code ? `<div class="code-copy-pill" onclick="copyBehestanCode('${c.code}', '${c.name}')" title="کپی فوری کد برای بهستان">📋 ${c.code} (کپی کد)</div>` : ''}
              ${c.examDate ? `<span style="color:var(--warning); margin-top:2px;">📝 امتحان: ${c.examDate}</span>` : ''}
            </div>
            <div class="course-item-actions">
              <button class="btn-icon btn-edit" onclick="startEditCourse('${c.id}')">✏️</button>
              <button class="btn-icon btn-delete" onclick="deleteCourse('${c.id}')">✕</button>
            </div>
          `;
          listContainer.appendChild(item);
        }
      });

      document.getElementById('unitsBadge').innerText = `${totalUnits} Units`;
      document.getElementById('courseCountBadge').innerText = `${plan.courses.length} درس`;
      document.getElementById('captureUnitsTotal').innerText = `${totalUnits} واحد`;
      updateHomeDashboardStats();
      if (typeof populateFreeTimePlanOptions === 'function') populateFreeTimePlanOptions();
      if (typeof populateFocusCourseOptions === 'function') populateFocusCourseOptions();
    }

    let activeDrag = null;
    function initDrag(e) {
      if (e.button !== 0) return;
      const card = e.currentTarget;
      const course = getActivePlan().courses.find(c => c.id === card.getAttribute('data-id'));
      if (!course) return;
      const session = course.sessions.find(s => s.sessionId === card.getAttribute('data-session-id'));
      if (!session) return;
      activeDrag = { card, session, startX: e.clientX, startY: e.clientY, originalRight: (session.start - BASE_HOUR) * HOUR_WIDTH, duration: session.end - session.start, moved: false };
      document.addEventListener('mousemove', onDragging);
      document.addEventListener('mouseup', onDragEnd);
    }
    function onDragging(e) {
      if (!activeDrag) return;
      const deltaX = activeDrag.startX - e.clientX;
      if (Math.abs(deltaX) > 3 || Math.abs(activeDrag.startY - e.clientY) > 3) activeDrag.moved = true;
      if (!activeDrag.moved) return;
      let currentRight = Math.max(0, Math.min(activeDrag.originalRight + deltaX, (14 - activeDrag.duration) * HOUR_WIDTH));
      activeDrag.card.style.right = `${currentRight + 2}px`;
    }
    function onDragEnd(e) {
      if (!activeDrag) return;
      document.removeEventListener('mousemove', onDragging);
      document.removeEventListener('mouseup', onDragEnd);
      if (!activeDrag.moved) { activeDrag = null; return; }
      const { card, session, duration } = activeDrag;
      let newStart = Math.round((BASE_HOUR + ((parseFloat(card.style.right) - 2) / HOUR_WIDTH)) * 2) / 2;
      newStart = Math.max(7.5, Math.min(newStart, 21.5 - duration));
      let newEnd = newStart + duration;
      let targetDay = session.day;
      for (let d = 0; d < 7; d++) {
        const rect = document.getElementById(`row-${d}`).getBoundingClientRect();
        if (e.clientY >= rect.top && e.clientY <= rect.bottom) { targetDay = d; break; }
      }
      let conflict = false;
      for (const c of getActivePlan().courses) {
        for (const s of c.sessions) {
          if (s.sessionId !== session.sessionId && s.day === targetDay && newStart < s.end && newEnd > s.start) conflict = true;
        }
      }
      if (conflict) showToast(`⚠️ تداخل زمانی در روز ${dayNames[targetDay]}!`);
      else { session.day = targetDay; session.start = newStart; session.end = newEnd; saveAndRender(); }
      renderSchedule();
      activeDrag = null;
    }

    function exportSchedule() {
      const area = document.getElementById('captureArea');
      html2canvas(area, { backgroundColor: '#060b16', scale: 2 }).then(canvas => {
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = `iut_schedule_${getActivePlan().name}.png`;
        link.click();
      });
    }

    async function exportAllPlans() {
      const orig = activePlanId;
      for (const p of schedulePlans) {
        switchPlan(p.id);
        await new Promise(r => setTimeout(r, 200));
        const canvas = await html2canvas(document.getElementById('captureArea'), { backgroundColor: '#060b16', scale: 2 });
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = `iut_schedule_${p.name}.png`;
        link.click();
        await new Promise(r => setTimeout(r, 350));
      }
      switchPlan(orig);
    }

