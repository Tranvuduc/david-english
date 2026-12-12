/* assets/home.js — Trang chủ tối giản (David English).
   Nút hero + 4 bước "Lộ trình của bạn" + thẻ "Tiếp tục học".
   Đọc tiến độ từ window.DEProgress (assets/progress.js: de-progress-v1),
   điểm thi cuối cấp (de-quiz-v1), kết quả xếp lớp (elc-last-*), và thăm dò
   /api/ping cho bước chứng chỉ (trả JSON {ok:true} mới tính là chạy —
   trang chủ HTML trả về khi worker chưa chạy KHÔNG tính).
   Mọi trạng thái mặc định an toàn khi JS/progress không có: hero = kiểm tra
   trình độ, bước 1 hiện tại, bước 4 "Bước sau". Không bịa trạng thái nào. */
(function () {
  'use strict';

  var QUIZ_PASS = 12; /* mọi cấp: 12/15 = 80% */
  /* Chứng chỉ A1–C2, tính theo MỘT trong hai lộ trình mỗi cấp (tổng quát
     hoặc Kingdom English) + bài kiểm tra cuối cấp của chính lộ trình đó
     (de-quiz-v1[level] cho tổng quát, de-quiz-v1['k'+level] cho Kingdom). */
  var LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
  var TRACK_TOTALS = {
    a1: { general: 10, kingdom: 10 }, a2: { general: 10, kingdom: 10 },
    b1: { general: 8, kingdom: 12 }, b2: { general: 8, kingdom: 6 },
    c1: { general: 8, kingdom: 8 }, c2: { general: 8, kingdom: 8 }
  };
  var FINAL_PATH = {
    general: { a1: '/hoc/a1/kiem-tra-cuoi-cap.html', a2: '/hoc/a2/kiem-tra-cuoi-cap.html',
               b1: '/hoc/b1/kiem-tra-cuoi-cap.html', b2: '/hoc/b2/kiem-tra-cuoi-cap.html',
               c1: '/hoc/c1/kiem-tra-cuoi-cap.html', c2: '/hoc/c2/kiem-tra-cuoi-cap.html' },
    kingdom: { a1: '/hoc/kingdom-a1/kiem-tra-cuoi-cap.html', a2: '/hoc/kingdom-a2/kiem-tra-cuoi-cap.html',
               b1: '/hoc/kingdom-b1/kiem-tra-cuoi-cap.html', b2: '/hoc/kingdom-b2/kiem-tra-cuoi-cap.html',
               c1: '/hoc/kingdom-c1/kiem-tra-cuoi-cap.html', c2: '/hoc/kingdom-c2/kiem-tra-cuoi-cap.html' }
  };

  function quizOf(quiz, level, track) {
    return (track === 'kingdom' ? quiz['k' + level] : quiz[level]) || {};
  }
  function quizPassed(q) {
    return typeof q.score === 'number' && q.score >= QUIZ_PASS &&
      (q.total === undefined || q.total === 15);
  }
  /* Cấp/lộ trình đầu tiên đủ điều kiện chứng chỉ, hoặc lộ trình đã học
     xong bài nhưng chưa đạt bài kiểm tra cuối cấp (để gợi ý thi). */
  function certStatus(stats, quiz) {
    var perTrack = stats.perLevelTrack || {};
    var totals = stats.trackTotals || TRACK_TOTALS;
    var readyToTest = null;
    for (var i = 0; i < LEVELS.length; i++) {
      var lv = LEVELS[i];
      var tracks = ['general', 'kingdom'];
      for (var j = 0; j < tracks.length; j++) {
        var track = tracks[j];
        var doneCount = (perTrack[lv] && perTrack[lv][track]) || 0;
        if (doneCount < totals[lv][track]) { continue; }
        var q = quizOf(quiz, lv, track);
        if (quizPassed(q)) {
          return { eligible: { level: lv, track: track, quiz: q }, readyToTest: null };
        }
        if (!readyToTest) { readyToTest = { level: lv, track: track }; }
      }
    }
    return { eligible: null, readyToTest: readyToTest };
  }
  function trackLabel(track) {
    return track === 'kingdom' ? 'Kingdom English' : 'tổng quát';
  }

  function loadJSON(key) {
    try {
      var d = JSON.parse(localStorage.getItem(key) || '{}');
      return (d && typeof d === 'object') ? d : {};
    } catch (e) { return {}; }
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Kết quả xếp lớp gần nhất (elc-last-<id> = {label, date}), nếu có. */
  function placementResult() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('elc-last-') === 0) {
          var v = JSON.parse(localStorage.getItem(k) || 'null');
          if (v && v.label) { return v; }
        }
      }
    } catch (e) { /* bỏ qua */ }
    return null;
  }

  function setNote(n, html) {
    var el = document.querySelector('[data-step-note="' + n + '"]');
    if (el) { el.innerHTML = html; }
  }

  function setState(n, cls, label) {
    var el = document.querySelector('[data-step-state="' + n + '"]');
    if (!el) { return; }
    el.textContent = label;
    el.className = 'de-step-state ' + cls;
    var li = el.closest ? el.closest('.de-step') : null;
    if (li) {
      li.classList.remove('is-done', 'is-current', 'is-locked');
      li.classList.add(cls === 'chip-ok' ? 'is-done'
        : cls === 'chip-new' ? 'is-current' : 'is-locked');
    }
  }

  function setStep4(live, eligible) {
    if (!live) {
      setState(4, 'muted', 'Bước sau');
      setNote(4, 'Cần xong đủ bài của một cấp (A1–C2) + thi cuối cấp ≥12/15 để nhận chứng chỉ.');
      return;
    }
    if (eligible) {
      setState(4, 'chip-new', 'Đủ điều kiện');
      setNote(4, 'Bạn đã đủ điều kiện — nhận chứng chỉ ngay.');
    } else {
      setState(4, 'muted', 'Bước sau');
      setNote(4, 'Cần xong đủ bài của một cấp (A1–C2) + thi cuối cấp ≥12/15.');
    }
  }

  function probeCert(eligible) {
    var done = false;
    function finish(live) {
      if (done) { return; }
      done = true;
      setStep4(live, eligible);
    }
    try {
      var ctl = ('AbortController' in window) ? new AbortController() : null;
      var t = setTimeout(function () {
        if (ctl) { ctl.abort(); }
        finish(false);
      }, 3000);
      fetch('/api/ping', ctl ? { signal: ctl.signal } : {})
        .then(function (r) { return r.json(); })
        .then(function (d) { clearTimeout(t); finish(d && d.ok === true); })
        .catch(function () { clearTimeout(t); finish(false); });
    } catch (e) { finish(false); }
  }

  function init() {
    var DP = window.DEProgress;
    var stats = DP ? DP.getStats() : { totalDone: 0, perLevel: {}, nextLesson: null, streakDays: 0 };
    var quiz = loadJSON('de-quiz-v1');
    var placement = placementResult();
    var cert = certStatus(stats, quiz);
    var certEligible = !!cert.eligible;

    /* Nút hero: có tiến độ thì "Học tiếp", hết bài thì thi/chứng chỉ. */
    var cta = document.getElementById('hero-cta');
    if (cta) {
      /* Có tiến độ (de-progress-v1 có bài đã xong) mới đổi nút; chưa có
         tiến độ thì giữ mặc định "Kiểm tra trình độ" — nextLesson luôn có
         (bài đầu tiên) kể cả khi chưa học bài nào, nên không dùng nó để
         biết có tiến độ hay không. */
      if (stats.totalDone > 0 && stats.nextLesson) {
        cta.textContent = 'Học tiếp: ' + stats.nextLesson.title;
        cta.setAttribute('href', stats.nextLesson.path);
      } else if (stats.totalDone > 0) {
        if (certEligible) {
          cta.textContent = 'Nhận chứng chỉ';
          cta.setAttribute('href', '/chung-chi/');
        } else if (cert.readyToTest) {
          cta.textContent = 'Thi cuối cấp ' + cert.readyToTest.level.toUpperCase();
          cta.setAttribute('href', FINAL_PATH[cert.readyToTest.track][cert.readyToTest.level]);
        } else {
          cta.textContent = 'Xem tất cả trình độ';
          cta.setAttribute('href', '/trinh-do/');
        }
      }
    }

    /* Thẻ "Tiếp tục học" (hộp tiến độ): chỉ hiện khi đã có tiến độ. */
    var box = document.querySelector('[data-de-progress-box]');
    if (box && stats.totalDone === 0 && (stats.streakDays || 0) === 0) {
      box.style.display = 'none';
    }

    /* Bước 1 — Kiểm tra trình độ. */
    if (placement) {
      setState(1, 'chip-ok', '✓ Xong');
      setNote(1, 'Đã kiểm tra: ' + esc(placement.label)
        + (placement.date ? ' (' + esc(placement.date) + ')' : '')
        + ' — làm lại bất cứ lúc nào.');
    } else if (stats.totalDone > 0) {
      setState(1, 'chip-ok', '✓ Xong');
      setNote(1, 'Bạn đã bắt đầu học — làm bài kiểm tra bất cứ lúc nào để biết trình độ.');
    } else {
      setState(1, 'chip-new', 'Bước hiện tại');
    }

    /* Bước 2 — Học từng bài. */
    if (stats.totalDone > 0 && !stats.nextLesson) {
      setState(2, 'chip-ok', '✓ Xong');
      setNote(2, 'Đã học xong tất cả ' + stats.totalDone + ' bài.');
    } else if (stats.totalDone > 0 && stats.nextLesson) {
      setState(2, 'chip-new', 'Bước hiện tại');
      setNote(2, 'Bài tiếp theo: ' + esc(stats.nextLesson.level.toUpperCase())
        + ' — ' + esc(stats.nextLesson.title));
    } else {
      setState(2, 'muted', 'Bước sau');
    }

    /* Bước 3 — Thi cuối cấp (cấp/lộ trình nào đủ bài trước thì thi cấp đó). */
    if (cert.eligible) {
      setState(3, 'chip-ok', '✓ Xong');
      setNote(3, 'Đã đạt ' + cert.eligible.quiz.score + '/'
        + (cert.eligible.quiz.total || 15) + ' ở bài kiểm tra cuối cấp '
        + cert.eligible.level.toUpperCase() + ' (' + trackLabel(cert.eligible.track)
        + ') — đủ điều kiện nhận chứng chỉ.');
    } else if (cert.readyToTest) {
      setState(3, 'chip-new', 'Bước hiện tại');
      setNote(3, 'Bạn đã học xong đủ bài ' + cert.readyToTest.level.toUpperCase()
        + ' (' + trackLabel(cert.readyToTest.track)
        + ') — làm bài kiểm tra cuối cấp ngay.');
    } else {
      setState(3, 'muted', 'Bước sau');
    }

    /* Bước 4 — Nhận chứng chỉ: thăm dò worker, mặc định "Bước sau". */
    probeCert(certEligible);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
