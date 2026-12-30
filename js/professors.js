    /* ------------------------------------------------------------- */
    /* ماژول ۶: دفترچه اساتید و قالب آماده ایمیل رسمی */
    /* ------------------------------------------------------------- */
    let professorsData = JSON.parse(localStorage.getItem('iut_professors_v1') || '[]');

    function renderProfessors() {
      const list = document.getElementById('professorsList');
      if (!list) return;
      if (professorsData.length === 0) {
        list.innerHTML = `<div style="font-size:0.78rem; color:var(--text-muted); text-align:center; padding:12px;">هنوز اطلاعات استادی ذخیره نشده است.</div>`;
        return;
      }
      list.innerHTML = professorsData.map((p, idx) => `
        <div class="course-item">
          <div class="course-item-info">
            <strong>👨‍🏫 ${p.name}</strong>
            <span>📍 اتاق: ${p.room || '-'} | 🕒 حضور: ${p.hours || '-'}</span>
            ${p.email ? `<div class="code-copy-pill" onclick="navigator.clipboard.writeText('${p.email}'); showToast('ایمیل استاد کپی شد!')">📧 ${p.email}</div>` : ''}
          </div>
          <button class="btn-icon btn-delete" onclick="deleteProfessor(${idx})">✕</button>
        </div>
      `).join('');
    }

    function addProfessor() {
      const name = document.getElementById('profName').value.trim();
      const email = document.getElementById('profEmail').value.trim();
      const room = document.getElementById('profRoom').value.trim();
      const hours = document.getElementById('profHours').value.trim();
      if (!name) return showToast('نام استاد را وارد کنید.');
      professorsData.push({ name, email, room, hours });
      document.getElementById('profName').value = '';
      document.getElementById('profEmail').value = '';
      document.getElementById('profRoom').value = '';
      document.getElementById('profHours').value = '';
      localStorage.setItem('iut_professors_v1', JSON.stringify(professorsData));
      renderProfessors();
    }
    function deleteProfessor(idx) {
      professorsData.splice(idx, 1);
      localStorage.setItem('iut_professors_v1', JSON.stringify(professorsData));
      renderProfessors();
    }

    function generateOfficialEmail() {
      const type = document.getElementById('emailTplType').value;
      const prof = document.getElementById('emailProfName').value.trim() || '[نام استاد]';
      const course = document.getElementById('emailCourseName').value.trim() || '[نام درس]';
      const student = document.getElementById('emailStudentInfo').value.trim() || '[نام و شماره دانشجویی]';
      let body = '';

      if (type === 'deadline') {
        body = `موضوع: درخواست تمدید مهلت تحویل تمرین/گزارش‌کار درس ${course}\n\nاستاد گرامی جناب آقای / سرکار خانم ${prof}\nبا سلام و احترام،\n\nاینجانب ${student} دانشجوی درس «${course}»، به استحضار می‌رساند بخش عمده‌ای از تکلیف/گزارش‌کار مربوطه را تکمیل نموده‌ام؛ اما به دلیل فشردگی امتحانات و تکالیف این هفته، در صورت صلاحدید و امکان، تقاضا دارم مهلت تحویل آن را به مدت ۴۸ ساعت تمدید فرمایید تا بتوانم فایل نهایی را با کیفیت کامل خدمتتان ارسال نمایم.\n\nپیشاپیش از لطف، همراهی و وقت ارزشمندتان کمال تشکر را دارم.\n\nبا احترام فراوان،\n${student}`;
      } else if (type === 'grade') {
        body = `موضوع: درخواست بازبینی نمره درس ${course}\n\nاستاد ارجمند جناب آقای / سرکار خانم ${prof}\nبا سلام و ادب،\n\nضمن تشکر از زحمات جنابعالی در طول نیم‌سال تحصیلی برای درس «${course}»، اینجانب ${student} پس از مشاهده نمره ثبت‌شده، با توجه به نحوه پاسخگویی در جلسه آزمون و فعالیت‌های طول ترم، گمان می‌کنم احتمال خطای سهوی در ثبت یا جمع بارم وجود داشته باشد. در صورت امکان، خواهشمندم دستور فرمایید برگه اینجانب مجدداً مورد بازبینی قرار گیرد.\n\nاز بذل توجه و راهنمایی شما بسیار سپاسگزارم.\n\nبا تجدید احترام،\n${student}`;
      } else if (type === 'meeting') {
        body = `موضوع: درخواست هماهنگی وقت ملاقات حضوری - درس ${course}\n\nاستاد گرامی جناب آقای / سرکار خانم ${prof}\nبا سلام و احترام،\n\nاینجانب ${student} دانشجوی درس «${course}»، جهت طرح چند پرسش علمی و رفع اشکال در خصوص مباحث اخیر، تقاضای حضور در دفتر جنابعالی را دارم. لطفاً بفرمایید در کدام بازه زمانی از ساعات حضور هفتگی امکان مراجعه حضوری برایم فراهم است.\n\nبا تشکر و احترام،\n${student}`;
      } else if (type === 'recom') {
        body = `موضوع: درخواست صدور توصیه‌نامه علمی (Recommendation Letter)\n\nاستاد فرهیخته جناب آقای / سرکار خانم ${prof}\nبا سلام و احترام،\n\nاینجانب ${student} که افتخار گذراندن درس «${course}» را در محضر جنابعالی داشته‌ام، در حال تکمیل مدارک علمی خود هستم. با توجه به شناخت جنابعالی از عملکرد تحصیلی بنده، در صورت صلاحدید تقاضا دارم با صدور توصیه‌نامه علمی اینجانب را یاری فرمایید. در صورت موافقت، خلاصه رزومه و ریزنمرات خود را به پیوست تقدیم خواهم کرد.\n\nبا سپاس بیکران از لطف شما،\n${student}`;
      } else {
        body = `موضوع: درخواست مجوز اخذ / هم‌نیازی درس ${course}\n\nاستاد گرامی جناب آقای / سرکار خانم ${prof}\nبا سلام و احترام،\n\nاینجانب ${student} متقاضی اخذ درس «${course}» در نیم‌سال جاری هستم. با توجه به برنامه چارت تحصیلی و شرایط واحدهای باقی‌مانده، در صورت صلاحدید موافقت خود را با اخذ/هم‌نیازی این درس در سامانه بهستان اعلام فرمایید.\n\nبا تشکر و احترام،\n${student}`;
      }
      document.getElementById('emailOutputArea').value = body;
    }

    function copyEmailTemplate() {
      const val = document.getElementById('emailOutputArea').value;
      navigator.clipboard.writeText(val).then(() => showToast('متن ایمیل رسمی کپی شد! آماده ارسال ✉️'));
    }

