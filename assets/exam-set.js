/* assets/exam-set.js — Chấm đề luyện tập TOEIC/IELTS/PTE (Phase 2 stage 3).
   Trang đề render câu hỏi dạng tĩnh (radio + đáp án ẩn, class fq-q như
   bài kiểm tra cuối cấp); file này chấm điểm thô x/y + %, hiện đáp án +
   giải thích từng câu, ghi câu sai vào sổ tay lỗi sai (DEMistakes trong
   retention.js) + tính chuỗi ngày học, lưu kết quả gần nhất vào
   localStorage "de-exam-v1" = {"toeic-1": {score, total, date}, ...}.
   KHÔNG quy đổi điểm thô ra band/điểm thi — đề tự biên soạn, không phải
   đề thi thật; chỉ hiện lại mức mục tiêu ghi trong phụ đề của đề. */
(function () {
  'use strict';

  var EXAM_KEY = 'de-exam-v1';

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function saveResult(key, score, total) {
    try {
      var data = {};
      try { data = JSON.parse(localStorage.getItem(EXAM_KEY) || '{}') || {}; } catch (e) { data = {}; }
      data[key] = { score: score, total: total, date: todayStr() };
      localStorage.setItem(EXAM_KEY, JSON.stringify(data));
    } catch (e) { /* Bộ nhớ đầy hoặc bị chặn: điểm chỉ không lưu được. */ }
  }

  function init() {
    var box = document.getElementById('exam-set');
    if (!box) { return; }
    var key = (box.getAttribute('data-track') || '') + '-' + (box.getAttribute('data-set') || '');
    var target = box.getAttribute('data-target') || '';
    var gradeBtn = document.getElementById('exam-grade');
    var resetBtn = document.getElementById('exam-reset');
    var result = document.getElementById('exam-result');
    var questions = box.querySelectorAll('.fq-q');

    function grade() {
      var score = 0;
      var answered = 0;
      var firstBlank = null;
      for (var i = 0; i < questions.length; i++) {
        var checked = questions[i].querySelector('input[type="radio"]:checked');
        if (checked) {
          answered += 1;
          if (parseInt(checked.value, 10) === parseInt(questions[i].getAttribute('data-answer'), 10)) {
            score += 1;
          }
        } else if (!firstBlank) {
          firstBlank = questions[i];
        }
      }
      var total = questions.length;
      if (answered < total) {
        result.innerHTML = '<p><strong>Bạn mới làm ' + answered + '/' + total
          + ' câu.</strong> Hãy làm đủ ' + total + ' câu rồi bấm "Chấm bài" — '
          + 'đáp án và giải thích sẽ hiện sau khi chấm.</p>';
        if (firstBlank) { firstBlank.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        return;
      }
      for (var j = 0; j < questions.length; j++) {
        var q = questions[j];
        var correct = parseInt(q.getAttribute('data-answer'), 10);
        var chk = q.querySelector('input[type="radio"]:checked');
        var explain = q.querySelector('.fq-explain');
        if (explain) { explain.hidden = false; }
        q.classList.remove('fq-right', 'fq-wrong');
        q.classList.add(parseInt(chk.value, 10) === correct ? 'fq-right' : 'fq-wrong');
      }
      saveResult(key, score, total);
      /* Câu sai vào sổ tay lỗi sai + chuỗi ngày học (như final-quiz.js). */
      if (window.DEMistakes) {
        window.DEMistakes.touchStreak();
        var h1 = document.querySelector('h1');
        var title = h1 ? h1.textContent.trim() : document.title;
        for (var k = 0; k < questions.length; k++) {
          var qq = questions[k];
          var corr = parseInt(qq.getAttribute('data-answer'), 10);
          var chosen = qq.querySelector('input[type="radio"]:checked');
          var qText = ((qq.querySelector('p') || {}).textContent || '').trim();
          var labels = qq.querySelectorAll('label');
          if (parseInt(chosen.value, 10) !== corr) {
            window.DEMistakes.record({
              q: qText,
              chosen: labels[parseInt(chosen.value, 10)] ? labels[parseInt(chosen.value, 10)].textContent.trim() : '',
              correct: labels[corr] ? labels[corr].textContent.trim() : '',
              lesson: location.pathname,
              lessonTitle: title
            });
          } else {
            window.DEMistakes.clear(qText, location.pathname);
          }
        }
      }
      var pct = Math.round(score / total * 100);
      var html = '<h3>Kết quả: ' + score + '/' + total + ' (' + pct + '%)</h3>';
      html += '<p>Đây là điểm thô của một đề luyện tập tự biên soạn'
        + (target ? ' (mức mục tiêu của đề: ' + target + ')' : '')
        + ' — không phải điểm thi chính thức và trang không quy đổi điểm này ra band hay điểm thi thật. '
        + 'Hãy đọc giải thích từng câu bên trên, nhất là các câu sai.</p>';
      if (score < total) {
        html += '<p>Câu sai đã được ghi vào <a href="/so-tay-loi-sai.html">sổ tay lỗi sai</a> để bạn ôn lại.</p>';
      }
      html += '<p><strong>Muốn được chữa bài và lên lộ trình theo mục tiêu của bạn?</strong> '
        + 'Học thử miễn phí 2 buổi 60 phút qua Zoom với David — '
        + '<a href="https://zalo.me/0902821991" target="_blank" rel="noopener">nhắn Zalo 0902821991</a> để xếp lịch, '
        + 'không cần cam kết học tiếp.</p>';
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
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
