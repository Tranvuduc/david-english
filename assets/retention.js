/* assets/retention.js — Sổ tay lỗi sai + chuỗi ngày học (Phase 1 mục 9).
   Chỉ lưu trên trình duyệt (localStorage "de-mistakes-v1"), không tài khoản,
   không gửi về máy chủ.
   - Biến câu hỏi trắc nghiệm trong bài học (<details> có <ul> lựa chọn và
     dòng "Đáp án: X") thành bấm chọn được: chọn sai thì ghi vào sổ tay kèm
     đáp án đúng + liên kết bài học; chọn đúng/sai đều tính chuỗi ngày học.
   - Trang /so-tay-loi-sai.html: liệt kê lỗi sai, ôn lại, xóa từng câu/toàn bộ.
   Câu hỏi không có <ul> lựa chọn (vd câu hỏi đọc hiểu B1/B2) giữ nguyên. */
(function () {
  'use strict';

  var KEY = 'de-mistakes-v1';
  var MAX_ITEMS = 300;

  function load() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  }

  function save(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items.slice(0, MAX_ITEMS))); }
    catch (e) { /* bộ nhớ đầy/khóa: sổ tay chỉ không lưu được */ }
  }

  function todayStr() {
    var d = new Date();
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function touchStreak() {
    if (window.DEProgress && window.DEProgress.touchStreak) {
      window.DEProgress.touchStreak();
    }
  }

  /* Ghi một câu sai. Trùng câu hỏi + bài học thì tăng số lần sai. */
  function recordMistake(item) {
    var items = load();
    for (var i = 0; i < items.length; i++) {
      if (items[i].q === item.q && items[i].lesson === item.lesson) {
        items[i].chosen = item.chosen;
        items[i].correct = item.correct;
        items[i].count = (items[i].count || 1) + 1;
        items[i].date = todayStr();
        var moved = items.splice(i, 1)[0];
        items.unshift(moved);
        save(items);
        return;
      }
    }
    item.count = 1;
    item.date = todayStr();
    items.unshift(item);
    save(items);
  }

  /* Trả lời đúng một câu từng sai: gỡ khỏi sổ tay. */
  function clearMistake(q, lesson) {
    var items = load().filter(function (it) {
      return !(it.q === q && it.lesson === lesson);
    });
    save(items);
  }

  window.DEMistakes = {
    record: recordMistake,
    clear: clearMistake,
    list: load,
    touchStreak: touchStreak
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---- Tăng cường câu hỏi trắc nghiệm trong bài học ---- */
  function enhanceQuizzes() {
    var details = document.querySelectorAll('details');
    var lessonPath = location.pathname;
    var h1 = document.querySelector('h1');
    var lessonTitle = h1 ? h1.textContent.trim() : document.title;
    details.forEach(function (det) {
      var ul = det.querySelector('ul');
      var summary = det.querySelector('summary');
      if (!ul || !summary) { return; }
      var lis = ul.querySelectorAll('li');
      if (lis.length < 2) { return; }
      /* Đáp án đúng: dòng "Đáp án: X. ..." trong details (ngoài ul). */
      var answerText = '';
      det.querySelectorAll('p').forEach(function (p) {
        if (/Đáp án:/.test(p.textContent)) { answerText = p.textContent.trim(); }
      });
      var m = answerText.match(/Đáp án:\s*([A-D])\b/);
      if (!m) { return; }
      var correctLetter = m[1];
      var question = summary.textContent.trim();
      var options = [];
      lis.forEach(function (li) { options.push(li.textContent.trim()); });
      var correctText = '';
      options.forEach(function (opt) {
        if (opt.indexOf(correctLetter + '.') === 0 || opt.indexOf(correctLetter + ')') === 0) {
          correctText = opt;
        }
      });
      if (!correctText) { correctText = correctLetter; }

      det.classList.add('de-quiz');
      var hint = document.createElement('p');
      hint.className = 'de-quiz-hint muted';
      hint.textContent = 'Bấm vào một đáp án để trả lời — câu sai sẽ vào sổ tay lỗi sai để ôn lại.';
      ul.parentNode.insertBefore(hint, ul);
      lis.forEach(function (li, idx) {
        var letter = 'ABCD'[idx] || '';
        li.classList.add('de-quiz-opt');
        li.setAttribute('role', 'button');
        li.setAttribute('tabindex', '0');
        function choose() {
          if (det.dataset.answered) { return; }
          det.dataset.answered = '1';
          touchStreak();
          var chosenText = li.textContent.trim();
          var isCorrect = letter === correctLetter;
          lis.forEach(function (other, j) {
            other.classList.remove('de-quiz-opt');
            other.removeAttribute('tabindex');
            if ('ABCD'[j] === correctLetter) { other.classList.add('de-quiz-right'); }
          });
          if (!isCorrect) {
            li.classList.add('de-quiz-wrong');
            recordMistake({
              q: question,
              chosen: chosenText,
              correct: correctText,
              lesson: lessonPath,
              lessonTitle: lessonTitle
            });
            hint.innerHTML = 'Chưa đúng — câu này đã vào <a href="/so-tay-loi-sai.html">sổ tay lỗi sai</a> của bạn. Đáp án đúng được tô xanh.';
          } else {
            clearMistake(question, lessonPath);
            hint.textContent = 'Đúng rồi! Chuỗi ngày học của bạn đã được ghi nhận hôm nay.';
          }
          det.open = true;
        }
        li.addEventListener('click', choose);
        li.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); }
        });
      });
    });
  }

  /* ---- Trang sổ tay lỗi sai ---- */
  function renderNotebook() {
    var box = document.querySelector('[data-de-notebook]');
    if (!box) { return; }
    var items = load();
    if (!items.length) {
      box.innerHTML = '<p>Chưa có câu sai nào trong sổ tay. Làm bài tập trong các '
        + '<a href="/lo-trinh.html">bài học theo lộ trình</a> — câu nào trả lời sai '
        + 'sẽ tự động được ghi lại ở đây để ôn.</p>';
      return;
    }
    var html = '<p>Bạn có <strong>' + items.length + ' câu</strong> cần ôn lại. '
      + 'Ôn xong một câu (trả lời đúng lại trong bài học) thì câu đó tự rời sổ tay, '
      + 'hoặc bấm “Đã thuộc” để xóa.</p>';
    html += '<ol class="de-notebook">';
    items.forEach(function (it, i) {
      html += '<li class="de-notebook-item">'
        + '<p><strong>' + esc(it.q) + '</strong></p>'
        + '<p>Bạn đã chọn: <span class="de-notebook-wrong">' + esc(it.chosen) + '</span><br>'
        + 'Đáp án đúng: <span class="de-notebook-right">' + esc(it.correct) + '</span></p>'
        + '<p class="muted">Sai ' + (it.count || 1) + ' lần · lần cuối ' + esc(it.date || '')
        + ' · <a href="' + esc(it.lesson) + '">Ôn lại bài: ' + esc(it.lessonTitle || it.lesson) + '</a> '
        + '<button type="button" class="btn de-notebook-done" data-idx="' + i + '">Đã thuộc, xóa câu này</button></p>'
        + '</li>';
    });
    html += '</ol>';
    html += '<p><button type="button" class="btn" data-de-notebook-clear>Xóa toàn bộ sổ tay</button></p>';
    box.innerHTML = html;
    box.querySelectorAll('.de-notebook-done').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var items2 = load();
        items2.splice(parseInt(btn.getAttribute('data-idx'), 10), 1);
        save(items2);
        renderNotebook();
      });
    });
    var clearBtn = box.querySelector('[data-de-notebook-clear]');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        save([]);
        renderNotebook();
      });
    }
  }

  function init() {
    enhanceQuizzes();
    renderNotebook();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
