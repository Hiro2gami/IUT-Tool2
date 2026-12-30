    /* ------------------------------------------------------------- */
    /* ماژول ۷: ماشین‌حساب مهندسی، تبدیل واحد و فرمول‌نامه */
    /* ------------------------------------------------------------- */
    function sciInsert(token) {
      const disp = document.getElementById('sciCalcDisplay');
      disp.value += token;
      disp.focus();
    }
    function sciClear() { document.getElementById('sciCalcDisplay').value = ''; }
    function sciEvaluate() {
      const disp = document.getElementById('sciCalcDisplay');
      try {
        const res = Function('"use strict";return (' + disp.value + ')')();
        disp.value = Number.isFinite(res) ? Number(res.toPrecision(10)) : 'Error';
      } catch (e) { disp.value = 'Error'; }
    }

    const unitDefinitions = {
      length: { 'متر (m)': 1, 'سانتی‌متر (cm)': 0.01, 'میلی‌متر (mm)': 1e-3, 'میکرومتر (µm)': 1e-6, 'نانومتر (nm)': 1e-9, 'آنگستروم (Å)': 1e-10 },
      pressure: { 'پاسکال (Pa)': 1, 'کیلوپاسکال (kPa)': 1e3, 'بار (bar)': 1e5, 'اتمسفر (atm)': 101325, 'میلی‌متر جیوه (mmHg)': 133.322, 'PSI': 6894.76 },
      energy: { 'ژول (J)': 1, 'کیلوژول (kJ)': 1e3, 'کالری (cal)': 4.184, 'الکترون‌ولت (eV)': 1.60218e-19 },
      angle: { 'درجه (deg)': 1, 'رادیان (rad)': 180 / Math.PI },
      temp: { 'سلسیوس (°C)': 'C', 'کلوین (K)': 'K', 'فارنهایت (°F)': 'F' }
    };

    function populateConverterUnits() {
      const cat = document.getElementById('convCategory').value;
      const fromSel = document.getElementById('convFromUnit');
      const toSel = document.getElementById('convToUnit');
      if (!fromSel || !toSel) return;
      const keys = Object.keys(unitDefinitions[cat]);
      fromSel.innerHTML = keys.map(k => `<option value="${k}">${k}</option>`).join('');
      toSel.innerHTML = keys.map((k, i) => `<option value="${k}" ${i===1?'selected':''}>${k}</option>`).join('');
      runUnitConversion();
    }

    function runUnitConversion() {
      const cat = document.getElementById('convCategory').value;
      const fromU = document.getElementById('convFromUnit').value;
      const toU = document.getElementById('convToUnit').value;
      const val = parseFloat(document.getElementById('convInputVal').value);
      const out = document.getElementById('convOutputVal');
      if (isNaN(val)) { out.value = ''; return; }

      if (cat === 'temp') {
        let c = val;
        if (fromU.includes('K')) c = val - 273.15;
        else if (fromU.includes('F')) c = (val - 32) * 5 / 9;
        let res = c;
        if (toU.includes('K')) res = c + 273.15;
        else if (toU.includes('F')) res = (c * 9 / 5) + 32;
        out.value = res.toFixed(3);
      } else {
        const map = unitDefinitions[cat];
        const base = val * map[fromU];
        const res = base / map[toU];
        out.value = (Math.abs(res) < 1e-4 || Math.abs(res) >= 1e6) ? res.toExponential(4) : Number(res.toPrecision(7));
      }
    }

    let cheatSheets = JSON.parse(localStorage.getItem('iut_cheatsheet_v1') || '[{"title":"قانون براگ (بلورشناسی)","formula":"nλ = 2d·sin(θ)   |   1 Å = 0.1 nm"}]');
    function renderCheatSheet() {
      const grid = document.getElementById('cheatSheetGrid');
      if (!grid) return;
      grid.innerHTML = cheatSheets.map((item, idx) => `
        <div class="card" style="padding: 13px 15px; display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="font-size:0.82rem; color:var(--accent);">📌 ${item.title}</strong>
            <button class="btn-icon btn-delete" onclick="deleteCheatSheetItem(${idx})">✕</button>
          </div>
          <div style="background:#080c14; padding:8px 10px; border-radius:6px; border:1px solid var(--border-color); font-family:monospace; font-size:0.8rem; color:#fff;" dir="ltr">${item.formula}</div>
        </div>
      `).join('');
    }
    function addCheatSheetItem() {
      const title = document.getElementById('csTitle').value.trim();
      const formula = document.getElementById('csFormula').value.trim();
      if (!title || !formula) return showToast('عنوان و فرمول را وارد کنید.');
      cheatSheets.push({ title, formula });
      document.getElementById('csTitle').value = '';
      document.getElementById('csFormula').value = '';
      localStorage.setItem('iut_cheatsheet_v1', JSON.stringify(cheatSheets));
      renderCheatSheet();
    }
    function deleteCheatSheetItem(idx) {
      cheatSheets.splice(idx, 1);
      localStorage.setItem('iut_cheatsheet_v1', JSON.stringify(cheatSheets));
      renderCheatSheet();
    }

