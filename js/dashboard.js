    /* آمار زنده میز کار */
    function updateHomeDashboardStats() {
      let u = 0, pts = 0;
      const termsToCalc = gpaState.mode === 'term' ? [gpaState.terms[0]] : gpaState.terms;
      termsToCalc.forEach(t => {
        if (!t || !t.courses) return;
        t.courses.forEach(c => {
          if (!c.withdrawn && c.grade !== '' && c.grade !== null && !isNaN(c.grade)) {
            const units = parseInt(c.units) || 1;
            u += units; pts += Math.min(Math.max(parseFloat(c.grade), 0), 20) * units;
          }
        });
      });
      const gpaEl = document.getElementById('homeStatGpa');
      if (gpaEl) gpaEl.innerText = u > 0 ? `${(pts / u).toFixed(2)} / 20` : '-- / 20';

      const plan = getActivePlan();
      const totalU = plan.courses.reduce((acc, c) => acc + (parseInt(c.units) || 0), 0);
      const unitsEl = document.getElementById('homeStatUnits');
      if (unitsEl) unitsEl.innerText = `${totalU} واحد (${plan.name})`;

      const byCat = computePassedUnitsByCategory();
      const totalPassed = Object.values(byCat).reduce((a, b) => a + b, 0);
      const degPct = Math.min(100, Math.round((totalPassed / (degreeConfig.totalTarget || 140)) * 100));
      const degEl = document.getElementById('homeStatDegree');
      if (degEl) degEl.innerText = `${degPct}% (${totalPassed} واحد)`;

      const dlEl = document.getElementById('homeStatDeadlines');
      const navBadge = document.getElementById('navDeadlineBadge');
      if (dlEl) dlEl.innerText = `${deadlinesList.length} مورد`;
      if (navBadge) navBadge.innerText = deadlinesList.length;
    }

    function exportAllUserData() {
      const data = {
        gpa: localStorage.getItem('academic_assistant_state_v6'),
        plans: localStorage.getItem('iut_schedule_plans_v3'),
        activePlan: localStorage.getItem('iut_active_plan_id'),
        degree: localStorage.getItem('iut_degree_chart_v1'),
        deadlines: localStorage.getItem('iut_deadlines_v1'),
        professors: localStorage.getItem('iut_professors_v1'),
        cheatsheet: localStorage.getItem('iut_cheatsheet_v1'),
        todos: localStorage.getItem('iut_lounge_todos_v2'),
        scratchpad: localStorage.getItem('iut_lounge_scratchpad_v2'),
        focusLog: localStorage.getItem('iut_focus_log_v1')
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `IUT_Suite_Backup_${new Date().toISOString().slice(0,10)}.json`;
      a.click();
      showToast('فایل پشتیبان جامع دانلود شد 💾');
    }

    function importAllUserData(event) {
      const file = event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          if (data.gpa) localStorage.setItem('academic_assistant_state_v6', data.gpa);
          if (data.plans) localStorage.setItem('iut_schedule_plans_v3', data.plans);
          if (data.activePlan) localStorage.setItem('iut_active_plan_id', data.activePlan);
          if (data.degree) localStorage.setItem('iut_degree_chart_v1', data.degree);
          if (data.deadlines) localStorage.setItem('iut_deadlines_v1', data.deadlines);
          if (data.professors) localStorage.setItem('iut_professors_v1', data.professors);
          if (data.cheatsheet) localStorage.setItem('iut_cheatsheet_v1', data.cheatsheet);
          if (data.todos) localStorage.setItem('iut_lounge_todos_v2', data.todos);
          if (data.scratchpad !== undefined) localStorage.setItem('iut_lounge_scratchpad_v2', data.scratchpad);
          if (data.focusLog) localStorage.setItem('iut_focus_log_v1', data.focusLog);
          location.reload();
        } catch (err) { showToast('فایل پشتیبان معتبر نیست!'); }
      };
      reader.readAsText(file);
    }

    initGpaData();
    renderPlanTabs();
    renderSchedule();
    renderSessionsBuilder();
    renderDegreeChart();
    renderDeadlines();
    renderProfessors();
    generateOfficialEmail();
    populateConverterUnits();
    renderCheatSheet();
    initLounge();
    checkDiningAlert();
    initUniversityUpdates();
    updateHomeDashboardStats();
