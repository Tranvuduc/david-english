/* assets/final-quiz.js — Chấm bài kiểm tra cuối cấp C1/C2.
   Trang bài kiểm tra render câu hỏi dạng tĩnh (radio + đáp án ẩn);
   file này chỉ chấm điểm, hiện giải thích và lưu kết quả vào
   localStorage khóa "de-quiz-v1" = {"c1": {"score": n, "total": 15,
   "date": "YYYY-MM-DD"}, ...}. Đạt từ data-pass trở lên mới đủ điều
   kiện nhận chứng chỉ (xem /chung-chi/).
   CERT_ENABLED: false = trang chứng chỉ chưa mở — chỉ báo đủ điều kiện;
   true = hiện link nhận chứng chỉ. */
(function () {
  'use strict';

  var CERT_ENABLED = true;
  var QUIZ_KEY = 'de-quiz-v1';

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function loadQuiz() {
    try {
      var raw = localStorage.getItem(QUIZ_KEY);
      if (!raw) { return {}; }
      var data = JSON.parse(raw);
      return (data && typeof data === 'object') ? data : {};
    } catch (e) { return {}; }
  }

  function saveQuiz(level, score, total) {
    try {
      var data = loadQuiz();
      data[level] = { score: score, total: total, date: todayStr() };
      localStorage.setItem(QUIZ_KEY, JSON.stringify(data));
    } catch (e) { /* Bộ nhớ đầy hoặc bị chặn: điểm chỉ không lưu được. */ }
  }

  function init() {
    var box = document.getElementById('final-quiz');
    if (!box) { return; }
    var level = box.getAttribute('data-level') || '';
    /* Kingdom final: data-level="k<level>" (lưu de-quiz-v1["k<level>"]);
       chứng chỉ/hub vẫn theo cấp gốc <level>. */
    var isKingdom = /^k[a-c][12]$/.test(level);
    var baseLevel = isKingdom ? level.slice(1) : level;
    var levelLabel = (isKingdom ? 'Kingdom English ' : '') + baseLevel.toUpperCase();
    var pass = parseInt(box.getAttribute('data-pass'), 10) || 12;
    var gradeBtn = document.getElementById('fq-grade');
    var resetBtn = document.getElementById('fq-reset');
    var result = document.getElementById('fq-result');
    var questions = box.querySelectorAll('.fq-q');

    function grade() {
      var score = 0;
      var answered = 0;
      for (var i = 0; i < questions.length; i++) {
        var q = questions[i];
        var correct = parseInt(q.getAttribute('data-answer'), 10);
        var checked = q.querySelector('input[type="radio"]:checked');
        var explain = q.querySelector('.fq-explain');
        if (explain) { explain.hidden = false; }
        q.classList.remove('fq-right', 'fq-wrong');
        if (checked) {
          answered += 1;
          if (parseInt(checked.value, 10) === correct) {
            score += 1;
            q.classList.add('fq-right');
          } else {
            q.classList.add('fq-wrong');
          }
        } else {
          q.classList.add('fq-wrong');
        }
      }
      var total = questions.length;
      if (answered < total) {
        result.innerHTML = '<p><strong>Bạn mới làm ' + answered + '/' + total
          + ' câu.</strong> Hãy làm đủ 15 câu rồi bấm "Chấm bài".</p>';
        return;
      }
      saveQuiz(level, score, total);
      /* Phase 1: ghi câu sai vào sổ tay lỗi sai + tính chuỗi ngày học. */
      if (window.DEMistakes) {
        window.DEMistakes.touchStreak();
        for (var j = 0; j < questions.length; j++) {
          var qq = questions[j];
          var corr = parseInt(qq.getAttribute('data-answer'), 10);
          var chk = qq.querySelector('input[type="radio"]:checked');
          var qText = (qq.querySelector('p') || {}).textContent || '';
          var labels = qq.querySelectorAll('label');
          var corrText = labels[corr] ? labels[corr].textContent.trim() : '';
          if (chk && parseInt(chk.value, 10) !== corr) {
            window.DEMistakes.record({
              q: qText.trim(),
              chosen: labels[parseInt(chk.value, 10)] ? labels[parseInt(chk.value, 10)].textContent.trim() : '',
              correct: corrText,
              lesson: location.pathname,
              lessonTitle: document.querySelector('h1') ? document.querySelector('h1').textContent.trim() : document.title
            });
          } else if (chk) {
            window.DEMistakes.clear(qText.trim(), location.pathname);
          }
        }
      }
      var pct = Math.round(score / total * 100);
      var html = '<h3>Kết quả: ' + score + '/' + total + ' (' + pct + '%)</h3>';
      if (score >= pass) {
        html += '<p><strong>Đạt!</strong> Bạn đã đủ điều kiện về điểm kiểm tra cuối cấp '
          + levelLabel + ' (cần ' + pass + '/' + total + ').</p>';
        if (CERT_ENABLED) {
          html += '<p><a class="btn btn-primary" href="/chung-chi/?level=' + baseLevel
            + '">Nhận chứng chỉ ' + baseLevel.toUpperCase() + ' →</a></p>';
        } else {
          html += '<p>Trang cấp chứng chỉ ' + baseLevel.toUpperCase()
            + ' sẽ mở ở giai đoạn tiếp theo — điểm của bạn đã được lưu, '
            + 'quay lại trang này sau để nhận chứng chỉ.</p>';
        }
        html += '<p>Nhớ: để nhận chứng chỉ bạn còn cần đánh dấu đã học xong đủ bài của lộ trình '
          + levelLabel + ' (xem <a href="/trinh-do/' + baseLevel + '.html">trình độ '
          + baseLevel.toUpperCase() + '</a>).</p>';
      } else {
        html += '<p><strong>Chưa đạt.</strong> Bạn cần ít nhất ' + pass + '/' + total
          + ' (80%) để đủ điều kiện nhận chứng chỉ. Ôn lại các bài '
          + levelLabel + ' rồi làm lại — không giới hạn số lần làm.</p>';
      }
      if (score < total) {
        html += '<p>Câu sai đã được ghi vào <a href="/so-tay-loi-sai.html">sổ tay lỗi sai</a> để bạn ôn lại.</p>';
      }
      result.innerHTML = html;
      result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function reset() {
      var inputs = box.querySelectorAll('input[type="radio"]');
      for (var i = 0; i < inputs.length; i++) { inputs[i].checked = false; }
      var explains = box.querySelectorAll('.fq-explain');
      for (var j = 0; j < explains.length; j++) { explains[j].hidden = true; }
      for (var k = 0; k < questions.length; k++) {
        questions[k].classList.remove('fq-right', 'fq-wrong');
      }
      result.innerHTML = '';
    }

    if (gradeBtn) { gradeBtn.addEventListener('click', grade); }
    if (resetBtn) { resetBtn.addEventListener('click', reset); }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
