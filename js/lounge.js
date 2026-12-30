    /* ------------------------------------------------------------- */
    /* اتاق تمرکز و آرامش ذهن */
    /* ------------------------------------------------------------- */
    const zenQuotes = [
      { text: "دریغ است ایران که ویران شود / کنام پلنگان و شیران شود", author: "فردوسی (شاهنامه)" },
      { text: "پیروزی نصیب کسانی می‌شود که بیش از دیگران استقامت دارند.", author: "کوروش بزرگ" },
      { text: "The only way to do great work is to love what you do.\nتنها راه انجام دادن کارهای بزرگ این است که عاشق کاری باشی که انجام می‌دهی.", author: "Steve Jobs" },
      { text: "It does not matter how slowly you go as long as you do not stop.\nمهم نیست چقدر آهسته حرکت می‌کنی، تا زمانی که متوقف نشوی.", author: "Confucius" },
      { text: "In the middle of difficulty lies opportunity.\nدر میان سختی‌ها، فرصت‌ها نهفته‌اند.", author: "Albert Einstein" },
      { text: "Per aspera ad astra.\nاز میان سختی‌ها به سوی ستارگان.", author: "ضرب‌المثل لاتین" }
    ];

    let breathingInterval = null, breathingSecInterval = null, breathingActive = false;
    let pomoTimeLeft = 25 * 60, pomoInterval = null, pomoRunning = false, currentPomoMins = 25;
    let todos = JSON.parse(localStorage.getItem('iut_lounge_todos_v2') || '[]');

    function initLounge() { rotateQuote(); renderTodos(); loadScratchpad(); if (typeof populateFocusCourseOptions === 'function') populateFocusCourseOptions(); if (typeof renderFocusStats === 'function') renderFocusStats(); }
    function rotateQuote() {
      const randomQ = zenQuotes[Math.floor(Math.random() * zenQuotes.length)];
      document.getElementById('zenQuoteText').innerText = `«${randomQ.text}»`;
      document.getElementById('zenQuoteAuthor').innerText = randomQ.author;
    }
    function copyCurrentQuote() {
      navigator.clipboard.writeText(`${document.getElementById('zenQuoteText').innerText} — ${document.getElementById('zenQuoteAuthor').innerText}`).then(() => showToast('نقل‌قول کپی شد 📋'));
    }

    function toggleBreathing() {
      const btn = document.getElementById('btnBreatheToggle');
      const text = document.getElementById('breatheText');
      const subTimer = document.getElementById('breatheSubTimer');
      const circle = document.getElementById('breatheCircle');
      const glow = document.getElementById('breatheGlow');

      if (breathingActive) {
        clearInterval(breathingInterval); clearInterval(breathingSecInterval);
        breathingActive = false; btn.innerText = 'شروع چرخه تنفس ۴ ثانیه‌ای'; text.innerText = 'شروع';
        if (subTimer) subTimer.innerText = '';
        circle.style.transform = 'scale(0.85)'; glow.style.transform = 'scale(0.8)';
        return;
      }
      breathingActive = true; btn.innerText = 'توقف تمرین تنفس';
      let step = 0;
      function stepCycle() {
        let secLeft = 4;
        if (subTimer) subTimer.innerText = `${secLeft}s`;
        clearInterval(breathingSecInterval);
        breathingSecInterval = setInterval(() => { secLeft--; if (secLeft >= 1 && subTimer) subTimer.innerText = `${secLeft}s`; }, 1000);
        if (step === 0) { text.innerText = 'دَم عمیق...'; circle.style.transform = 'scale(1.25)'; glow.style.transform = 'scale(1.35)'; step = 1; }
        else if (step === 1) { text.innerText = 'حبس نفس...'; step = 2; }
        else { text.innerText = 'بازدَم آرام...'; circle.style.transform = 'scale(0.85)'; glow.style.transform = 'scale(0.8)'; step = 0; }
      }
      stepCycle();
      breathingInterval = setInterval(stepCycle, 4000);
    }

    let audioCtx = null, ambientNode = null, isAmbientPlaying = false;
    function toggleAmbientSound() {
      const btn = document.getElementById('btnAmbientNoise');
      if (isAmbientPlaying) {
        if (ambientNode) { try { ambientNode.stop(); } catch(e) {} ambientNode.disconnect(); }
        isAmbientPlaying = false; btn.innerText = 'پخش صدای باران / نویز آرام';
        return;
      }
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const bufferSize = audioCtx.sampleRate * 3;
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + (0.02 * white)) / 1.02;
          lastOut = output[i];
          output[i] *= 0.25;
        }
        ambientNode = audioCtx.createBufferSource();
        ambientNode.buffer = noiseBuffer; ambientNode.loop = true;
        const filter = audioCtx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 650;
        ambientNode.connect(filter); filter.connect(audioCtx.destination);
        ambientNode.start(0);
        isAmbientPlaying = true; btn.innerText = '⏹ توقف صدای محیطی';
      } catch (err) {}
    }

    function setPomoMode(mins, btn) {
      clearInterval(pomoInterval); pomoRunning = false;
      document.getElementById('btnPomoStart').innerText = 'شروع تمرکز';
      document.querySelectorAll('.pomo-mode-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      currentPomoMins = mins; pomoTimeLeft = mins * 60;
      document.getElementById('customPomoMinutes').value = mins;
      updatePomoDisplay();
    }
    function setCustomPomoTime(val) {
      let mins = Math.min(Math.max(parseInt(val) || 25, 1), 180);
      setPomoMode(mins, null);
    }
    function updatePomoDisplay() {
      const m = Math.floor(pomoTimeLeft / 60), s = pomoTimeLeft % 60;
      document.getElementById('pomoTimerDisplay').innerText = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
      const bar = document.getElementById('pomoProgressBar');
      if (bar) bar.style.width = `${(pomoTimeLeft / (currentPomoMins * 60)) * 100}%`;
    }
    function togglePomodoro() {
      const btn = document.getElementById('btnPomoStart');
      if (pomoRunning) { clearInterval(pomoInterval); pomoRunning = false; btn.innerText = 'ادامه تمرکز'; }
      else {
        pomoRunning = true; btn.innerText = 'توقف موقت';
        pomoInterval = setInterval(() => {
          if (pomoTimeLeft > 0) { pomoTimeLeft--; updatePomoDisplay(); }
          else { clearInterval(pomoInterval); pomoRunning = false; btn.innerText = 'شروع تمرکز'; if (typeof logCompletedFocusSession === 'function') logCompletedFocusSession(currentPomoMins); else showToast('جلسه تمرکز به پایان رسید! 🎉'); pomoTimeLeft = currentPomoMins * 60; updatePomoDisplay(); }
        }, 1000);
      }
    }
    function resetPomodoro() { clearInterval(pomoInterval); pomoRunning = false; document.getElementById('btnPomoStart').innerText = 'شروع تمرکز'; pomoTimeLeft = currentPomoMins * 60; updatePomoDisplay(); }

    document.getElementById('todoInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addTodo(); } });
    function renderTodos() {
      const container = document.getElementById('todoList');
      if (!container) return;
      container.innerHTML = todos.map((t, idx) => `
        <div class="todo-item ${t.done ? 'done' : ''}">
          <div class="custom-check-label" onclick="toggleTodo(${idx})">
            <div class="custom-check-box"><svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></div>
            <span class="todo-text" style="font-size: 0.84rem;">${t.text}</span>
          </div>
          <button class="btn-icon btn-delete" onclick="deleteTodo(${idx})">✕</button>
        </div>
      `).join('');
      document.getElementById('todoCount').innerText = `${todos.filter(t => !t.done).length} باقی‌مانده`;
      updateHomeDashboardStats();
    }
    function addTodo() {
      const input = document.getElementById('todoInput');
      if (!input.value.trim()) return;
      todos.push({ text: input.value.trim(), done: false });
      input.value = '';
      localStorage.setItem('iut_lounge_todos_v2', JSON.stringify(todos));
      renderTodos();
    }
    function toggleTodo(idx) { todos[idx].done = !todos[idx].done; localStorage.setItem('iut_lounge_todos_v2', JSON.stringify(todos)); renderTodos(); }
    function deleteTodo(idx) { todos.splice(idx, 1); localStorage.setItem('iut_lounge_todos_v2', JSON.stringify(todos)); renderTodos(); }

    function saveScratchpad() {
      const val = document.getElementById('scratchpadArea').value;
      localStorage.setItem('iut_lounge_scratchpad_v2', val);
      document.getElementById('scratchpadCounter').innerText = `${val.length} کاراکتر (ذخیره شد)`;
    }
    function loadScratchpad() {
      const saved = localStorage.getItem('iut_lounge_scratchpad_v2');
      if (saved) document.getElementById('scratchpadArea').value = saved;
    }

