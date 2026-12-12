/* assets/certificate.js — Trang /chung-chi/ (David English).
   Hai chế độ, theo ?id= và ?level= trên URL:
   - Xác minh (?id=DE-...): GET /api/verify?id= -> vẽ chứng chỉ thật, hoặc báo
     "không tìm thấy mã này".
   - Nhận chứng chỉ (không ?id=): kiểm tra điều kiện trên chính trình duyệt
     (de-progress-v1: đủ bài của cấp; de-quiz-v1: final quiz >= 12/15),
     rồi POST /api/certificate. Máy chủ kiểm tra lại và cấp mã duy nhất
     DE-<LEVEL>-<NĂM>-<6 ký tự>; một email chỉ 1 mã mỗi cấp, xin lại trả mã cũ.
   Nếu Functions chưa chạy (fetch lỗi / 503), báo rõ ràng, không bịa mã.
   Tiến độ/điểm sống trên trình duyệt người học nên chứng chỉ này là xác nhận
   tự học, không phải chứng chỉ thi cử — dòng giới hạn (§5.1) in trên chứng chỉ
   và hiển thị trên trang. */
(function () {
  'use strict';

  var SITE = 'https://david-english-5w4.pages.dev';
  var LIMIT = 'Chứng chỉ hoàn thành khóa học trên David English — không phải chứng chỉ chính thức của Cambridge, ETS hay Pearson.';
  /* Mọi cấp A1–C2: {anyOf: [[lộ trình 1], [lộ trình 2]]} + LEVEL_TRACKS.
     Chứng chỉ: đủ bài một lộ trình + bài kiểm tra cuối cấp của chính lộ
     trình đó đạt 12/15 (tổng quát: de-quiz-v1[level]; Kingdom:
     de-quiz-v1['k' + level]). */
  var LEVEL_LESSONS = {
    a1: { anyOf: [[
      '/hoc/a1/chao-hoi-gioi-thieu.html',
      '/hoc/a1/so-dem-ngay-gio.html',
      '/hoc/a1/gia-dinh-cua-toi.html',
      '/hoc/a1/mon-an-va-do-uong.html',
      '/hoc/a1/nha-cua-toi.html',
      '/hoc/a1/mao-tu-va-so-nhieu.html',
      '/hoc/a1/kha-nang-voi-can.html',
      '/hoc/a1/hanh-dong-dang-dien-ra.html',
      '/hoc/a1/thoi-quen-hang-ngay.html',
      '/hoc/a1/cong-viec-va-nghe-nghiep.html',
    ], [
      '/hoc/kingdom-a1/ka1-lesson-01-god-creates-the-world.html',
      '/hoc/kingdom-a1/ka1-lesson-02-adam-and-eve-in-the-garden.html',
      '/hoc/kingdom-a1/ka1-lesson-03-noah-and-the-big-boat.html',
      '/hoc/kingdom-a1/ka1-lesson-04-abraham-trusts-god.html',
      '/hoc/kingdom-a1/ka1-lesson-05-joseph-and-his-brothers.html',
      '/hoc/kingdom-a1/ka1-lesson-06-moses-and-the-burning-bush.html',
      '/hoc/kingdom-a1/ka1-lesson-07-god-gives-the-ten-words.html',
      '/hoc/kingdom-a1/ka1-lesson-08-ruth-stays-with-naomi.html',
      '/hoc/kingdom-a1/ka1-lesson-09-a-baby-in-bethlehem.html',
      '/hoc/kingdom-a1/ka1-lesson-10-jesus-calls-his-friends.html',
    ]] },
    a2: { anyOf: [[
      '/hoc/a2/everyday-english.html',
      '/hoc/a2/mua-sam-hoi-gia.html',
      '/hoc/a2/du-lich-va-ky-nghi.html',
      '/hoc/a2/suc-khoe-va-co-the.html',
      '/hoc/a2/thoi-tiet-va-mua.html',
      '/hoc/a2/ke-chuyen-qua-khu.html',
      '/hoc/a2/so-sanh-hon-va-nhat.html',
      '/hoc/a2/ke-hoach-tuong-lai.html',
      '/hoc/a2/trai-nghiem-da-tung.html',
      '/hoc/a2/luat-le-va-loi-khuyen.html',
    ], [
      '/hoc/kingdom-a2/ka2-lesson-01-daniel-in-babylon.html',
      '/hoc/kingdom-a2/ka2-lesson-02-esther-saves-her-people.html',
      '/hoc/kingdom-a2/ka2-lesson-03-jonah-runs-away.html',
      '/hoc/kingdom-a2/ka2-lesson-04-jesus-heals-a-blind-man.html',
      '/hoc/kingdom-a2/ka2-lesson-05-the-good-samaritan.html',
      '/hoc/kingdom-a2/ka2-lesson-06-jesus-feeds-five-thousand.html',
      '/hoc/kingdom-a2/ka2-lesson-07-zacchaeus-changes.html',
      '/hoc/kingdom-a2/ka2-lesson-08-jesus-walks-on-water.html',
      '/hoc/kingdom-a2/ka2-lesson-09-the-empty-tomb.html',
      '/hoc/kingdom-a2/ka2-lesson-10-the-church-begins.html',
    ]] },
    b1: { anyOf: [[
      '/hoc/b1/b1-lesson-01-sermon-on-the-mount.html',
      '/hoc/b1/b1-lesson-02-life-of-david.html',
      '/hoc/b1/b1-lesson-03-prophets-isaiah.html',
      '/hoc/b1/b1-lesson-04-wisdom-proverbs-psalms.html',
      '/hoc/b1/b1-lesson-05-romans-justification.html',
      '/hoc/b1/b1-lesson-06-parables-kingdom.html',
      '/hoc/b1/b1-lesson-07-holy-spirit-acts.html',
      '/hoc/b1/b1-lesson-08-prayer-worship.html',
      '/hoc/b1/b1-lesson-09-church-one-body.html',
      '/hoc/b1/b1-lesson-10-money-work-contentment.html',
      '/hoc/b1/b1-lesson-11-mission-nations.html',
      '/hoc/b1/b1-lesson-12-revelation-hope.html',
    ], [
      '/hoc/b1-tong-quat/cong-viec-va-doi-song.html',
      '/hoc/b1-tong-quat/du-lich-tu-tuc.html',
      '/hoc/b1-tong-quat/suc-khoe-va-thoi-quen.html',
      '/hoc/b1-tong-quat/tien-bac-hang-ngay.html',
      '/hoc/b1-tong-quat/cong-nghe-va-mang-xa-hoi.html',
      '/hoc/b1-tong-quat/ke-chuyen-hap-dan.html',
      '/hoc/b1-tong-quat/moi-truong-song.html',
      '/hoc/b1-tong-quat/on-tap-thuyet-trinh-b1.html',
    ]] },
    b2: { anyOf: [[
      '/hoc/b2/b2-lesson-01-living-as-exiles.html',
      '/hoc/b2/b2-lesson-02-suffering-and-hope.html',
      '/hoc/b2/b2-lesson-03-wisdom-for-decisions.html',
      '/hoc/b2/b2-lesson-04-the-christian-mind.html',
      '/hoc/b2/b2-lesson-05-leadership-and-serving.html',
      '/hoc/b2/b2-lesson-06-evangelism-in-a-pluralist-world.html',
    ], [
      '/hoc/b2-tong-quat/su-nghiep-va-thang-tien.html',
      '/hoc/b2-tong-quat/tranh-luan-va-y-kien.html',
      '/hoc/b2-tong-quat/khoa-hoc-va-doi-song.html',
      '/hoc/b2-tong-quat/truyen-thong-va-tin-tuc.html',
      '/hoc/b2-tong-quat/quan-he-va-xa-hoi.html',
      '/hoc/b2-tong-quat/uoc-mo-va-dieu-kien.html',
      '/hoc/b2-tong-quat/kinh-doanh-va-khoi-nghiep.html',
      '/hoc/b2-tong-quat/on-tap-thuyet-trinh-b2.html',
    ]] },
    c1: { anyOf: [[
      '/hoc/c1/dam-phan-trong-cong-viec.html',
      '/hoc/c1/dan-dat-cuoc-hop.html',
      '/hoc/c1/doc-so-lieu-va-xu-huong.html',
      '/hoc/c1/thuyet-phuc-va-tranh-luan.html',
      '/hoc/c1/thay-doi-trong-cong-ty.html',
      '/hoc/c1/van-hoa-va-truyen-thong.html',
      '/hoc/c1/tien-bac-va-tuong-lai.html',
      '/hoc/c1/on-tap-thuyet-trinh-cuoi-cap.html',
    ], [
      '/hoc/kingdom-c1/kc1-lesson-01-the-gospel-of-the-kingdom.html',
      '/hoc/kingdom-c1/kc1-lesson-02-covenant-and-promise.html',
      '/hoc/kingdom-c1/kc1-lesson-03-the-cross-and-resurrection.html',
      '/hoc/kingdom-c1/kc1-lesson-04-the-holy-spirit-and-sanctification.html',
      '/hoc/kingdom-c1/kc1-lesson-05-reading-the-psalms-well.html',
      '/hoc/kingdom-c1/kc1-lesson-06-faith-and-works.html',
      '/hoc/kingdom-c1/kc1-lesson-07-the-church-and-culture.html',
      '/hoc/kingdom-c1/kc1-lesson-08-hope-and-new-creation.html',
    ]] },
    c2: { anyOf: [[
      '/hoc/c2/viet-hoc-thuat-chinh-xac.html',
      '/hoc/c2/tranh-luan-tinh-te.html',
      '/hoc/c2/hai-huoc-cham-biem-va-ham-y.html',
      '/hoc/c2/nghien-cuu-va-bang-chung.html',
      '/hoc/c2/dam-phan-cap-cao.html',
      '/hoc/c2/dien-thuyet-truoc-dam-dong.html',
      '/hoc/c2/van-ban-phuc-tap.html',
      '/hoc/c2/on-tap-bai-noi-cuoi-cap.html',
    ], [
      '/hoc/kingdom-c2/kc2-lesson-01-translating-the-bible-precisely.html',
      '/hoc/kingdom-c2/kc2-lesson-02-apologetics-with-gentleness.html',
      '/hoc/kingdom-c2/kc2-lesson-03-preaching-expository-sermons.html',
      '/hoc/kingdom-c2/kc2-lesson-04-theology-of-suffering-revisited.html',
      '/hoc/kingdom-c2/kc2-lesson-05-ethics-in-a-plural-age.html',
      '/hoc/kingdom-c2/kc2-lesson-06-poetry-and-prophecy.html',
      '/hoc/kingdom-c2/kc2-lesson-07-church-history-in-english.html',
      '/hoc/kingdom-c2/kc2-lesson-08-capstone-teaching-the-faith.html',
    ]] }
  };
  var LEVEL_TRACKS = {
    a1: ['general', 'kingdom'],
    a2: ['general', 'kingdom'],
    b1: ['kingdom', 'general'],
    b2: ['kingdom', 'general'],
    c1: ['general', 'kingdom'],
    c2: ['general', 'kingdom']
  };
  var LEVEL_NAMES = { a1: 'A1 — Khởi đầu', a2: 'A2 — Sơ cấp', b1: 'B1 — Trung cấp', b2: 'B2 — Trung cao cấp', c1: 'C1 — Nâng cao', c2: 'C2 — Thành thạo' };
  var LEVEL_SUB = { a1: 'Beginner · CEFR A1', a2: 'Elementary · CEFR A2', b1: 'Intermediate · CEFR B1', b2: 'Upper-Intermediate · CEFR B2', c1: 'Advanced · CEFR C1', c2: 'Proficiency · CEFR C2' };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function loadJSON(key) {
    try {
      var d = JSON.parse(localStorage.getItem(key) || '{}');
      return (d && typeof d === 'object') ? d : {};
    } catch (e) { return {}; }
  }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) { return esc(iso || ''); }
    return 'Ngày ' + parseInt(m[3], 10) + ' tháng ' + parseInt(m[2], 10)
      + ' năm ' + m[1];
  }

  function certHTML(rec) {
    var verifyUrl = SITE + '/chung-chi/?id=' + encodeURIComponent(rec.code);
    var levelName = rec.levelName || LEVEL_NAMES[rec.level] || rec.level.toUpperCase();
    var sub = LEVEL_SUB[rec.level] || '';
    return '<div class="toolbar">'
      + '<button type="button" onclick="window.print()">In / Lưu PDF</button> '
      + '<a href="/trinh-do/' + esc(rec.level) + '.html">← Quay lại trang '
      + esc(rec.level.toUpperCase()) + '</a></div>'
      + '<div class="cert">'
      + '<div class="seal">DAVID<br>ENGLISH</div>'
      + '<div class="brand">DAVID <span>ENGLISH</span></div>'
      + '<h2 class="cert-title">CHỨNG CHỈ HOÀN THÀNH KHÓA HỌC</h2>'
      + '<p class="subtitle">Certificate of Course Completion</p>'
      + '<p class="label">Chứng nhận rằng</p>'
      + '<p class="name">' + esc(rec.name) + '</p>'
      + '<p class="label">Đã hoàn thành trình độ</p>'
      + '<p class="level"><b>' + esc(levelName) + '</b> '
      + '<span class="level-sub">(' + esc(sub) + ')</span></p>'
      + '<p class="desc">Hoàn thành chương trình ' + esc(rec.level.toUpperCase())
      + (rec.track === 'kingdom' ? ' — lộ trình Kingdom English'
         : rec.track === 'general' ? ' — lộ trình tổng quát (General English)' : ' (một lộ trình đầy đủ)')
      + ' và bài kiểm tra cuối cấp (đạt '
      + esc(rec.score) + '/' + esc(rec.total) + ' — '
      + Math.round(rec.score / rec.total * 100)
      + '%), theo chương trình tiếng Anh miễn phí của David English, giải thích bằng tiếng Việt.</p>'
      + '<div class="row"><div class="sig"><div class="line">David Tran</div>'
      + '<div class="role">Giáo viên · David English</div></div>'
      + '<div class="sig" style="text-align:right"><div class="line">'
      + fmtDate(rec.date) + '</div><div class="role">Ngày hoàn thành</div></div></div>'
      + '<div class="codebox">Mã chứng chỉ: <code>' + esc(rec.code) + '</code><br>'
      + 'Xác minh tại: <a href="' + verifyUrl + '">' + verifyUrl + '</a></div>'
      + '<p class="limit">' + esc(LIMIT) + ' Chứng chỉ này xác nhận người học đã hoàn thành '
      + 'các bài học và bài kiểm tra cuối cấp của chính trang David English; không có giá trị thi cử hay tuyển dụng chính thức.</p>'
      + '</div>';
  }

  function showStatus(html, isError) {
    var box = $('cert-status');
    if (!box) { return; }
    box.innerHTML = html;
    box.className = isError ? 'status-box status-error' : 'status-box';
  }

  function trackQuiz(level, track) {
    var all = loadJSON('de-quiz-v1');
    return track === 'kingdom' ? all['k' + level] : all[level];
  }
  function quizPassed(quiz) {
    return !!(quiz && typeof quiz.score === 'number'
      && quiz.score >= 12 && quiz.total === 15);
  }
  /* Lộ trình đủ điều kiện đầu tiên (tổng quát trước, rồi Kingdom), hoặc null. */
  function eligiblePath(level) {
    var done = loadJSON('de-progress-v1').done || [];
    var spec = LEVEL_LESSONS[level];
    if (!spec) { return null; }
    var order = ['general', 'kingdom'];
    for (var i = 0; i < order.length; i++) {
      var track = order[i];
      var lessons = spec.anyOf[LEVEL_TRACKS[level].indexOf(track)];
      var quiz = trackQuiz(level, track);
      if (lessons.every(function (x) { return done.indexOf(x) !== -1; })
          && quizPassed(quiz)) {
        return { track: track, quiz: quiz };
      }
    }
    return null;
  }

  function checklistHTML(level) {
    var done = loadJSON('de-progress-v1').done || [];
    var spec = LEVEL_LESSONS[level] || { anyOf: [] };
    var sections = spec.anyOf.map(function (lessons, si) {
      var track = LEVEL_TRACKS[level][si];
      var label = track === 'kingdom'
        ? 'Kingdom English ' + level.toUpperCase() + ' (chuyên đề)'
        : level.toUpperCase() + ' tổng quát (General English)';
      var doneCount = lessons.filter(function (x) { return done.indexOf(x) !== -1; }).length;
      var items = lessons.map(function (x, i) {
        var ok = done.indexOf(x) !== -1;
        return '<li>' + (ok ? '✓ ' : '○ ') + '<a href="' + x + '">Bài ' + (i + 1) + '</a>'
          + (ok ? ' — đã học xong' : ' — chưa đánh dấu xong') + '</li>';
      }).join('');
      var quiz = trackQuiz(level, track);
      var quizHref = track === 'kingdom'
        ? '/hoc/kingdom-' + level + '/kiem-tra-cuoi-cap.html'
        : '/hoc/' + level + '/kiem-tra-cuoi-cap.html';
      var quizName = track === 'kingdom'
        ? 'Bài kiểm tra cuối cấp Kingdom English ' + level.toUpperCase()
        : 'Bài kiểm tra cuối cấp ' + level.toUpperCase() + ' tổng quát';
      var quizLine;
      if (quiz && typeof quiz.score === 'number') {
        var passed = quizPassed(quiz);
        quizLine = '<li>' + (passed ? '✓ ' : '○ ') + quizName + ': '
          + quiz.score + '/' + quiz.total
          + (passed ? ' — đạt (cần 12/15)' : ' — chưa đạt, cần 12/15 trở lên')
          + ' <a href="' + quizHref + '">Làm lại →</a></li>';
      } else {
        quizLine = '<li>○ ' + quizName + ': chưa làm '
          + '<a href="' + quizHref + '">Làm bài →</a></li>';
      }
      var complete = doneCount === lessons.length && quizPassed(quiz);
      return '<h3>Lộ trình ' + label + ': ' + doneCount + '/' + lessons.length + ' bài'
        + (complete ? ' — đủ điều kiện ✓' : '') + '</h3>'
        + '<ul class="check-list">' + items + quizLine + '</ul>';
    }).join('');
    var intro = '<p>Học đủ <strong>một trong hai lộ trình</strong> ' + level.toUpperCase()
      + ' (tổng quát hoặc Kingdom English) + bài kiểm tra cuối cấp '
      + '<strong>của chính lộ trình đó</strong> đạt 12/15. Hai lộ trình không cộng dồn với nhau.</p>';
    return '<h2>Điều kiện nhận chứng chỉ ' + level.toUpperCase() + '</h2>' + intro
      + sections
      + '<p>Tiến độ lưu trên trình duyệt của bạn — học trên máy '
      + 'khác thì đánh dấu lại trên máy đó.</p>';
  }

  function renderChecklist(level) {
    var box = $('cert-checklist');
    if (box) { box.innerHTML = checklistHTML(level); }
    var btn = document.querySelector('#cert-form button[type="submit"]');
    if (btn) { btn.disabled = !eligiblePath(level); }
  }

  function verifyMode(code) {
    var issue = $('cert-issue');
    if (issue) { issue.hidden = true; }
    showStatus('<p>Đang xác minh mã <code>' + esc(code) + '</code>…</p>', false);
    fetch('/api/verify?id=' + encodeURIComponent(code))
      .then(function (r) { return r.json().then(function (d) { return { status: r.status, d: d }; }); })
      .then(function (res) {
        if (!res.d.ok) {
          showStatus('<p><strong>Không tìm thấy chứng chỉ với mã này.</strong> '
            + esc(res.d.message || 'Hãy kiểm tra lại mã (định dạng DE-C1-2026-XXXXXX).')
            + '</p><p><a href="/chung-chi/">Nhận chứng chỉ của bạn →</a></p>', true);
          return;
        }
        var box = $('cert-result');
        box.innerHTML = certHTML(res.d);
        box.hidden = false;
        showStatus('<p><strong>Chứng chỉ hợp lệ.</strong> Mã '
          + esc(res.d.code) + ' cấp ngày ' + fmtDate(res.d.date) + '.</p>', false);
      })
      .catch(function () {
        showStatus('<p><strong>Hệ thống xác minh chưa phản hồi.</strong> Máy chủ chứng chỉ '
          + 'hiện không chạy — hãy thử lại sau.</p>', true);
      });
  }

  function issueMode(level) {
    var select = $('cert-level');
    if (select) {
      select.value = level;
      select.addEventListener('change', function () { renderChecklist(select.value); });
    }
    renderChecklist(level);
    var form = $('cert-form');
    if (!form) { return; }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = $('cert-name').value.trim();
      var email = $('cert-email').value.trim();
      var lv = $('cert-level').value;
      if (!name) {
        showStatus('<p><strong>Hãy nhập tên</strong> hiển thị trên chứng chỉ.</p>', true);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        showStatus('<p><strong>Email chưa đúng định dạng.</strong></p>', true);
        return;
      }
      var path = eligiblePath(lv);
      if (!path) {
        showStatus('<p><strong>Chưa đủ điều kiện.</strong> Hãy học đủ một lộ trình '
          + lv.toUpperCase() + ' (tổng quát hoặc Kingdom English) và đạt bài kiểm tra '
          + 'cuối cấp của chính lộ trình đó 12/15 trở lên — xem danh sách ở trên.</p>', true);
        return;
      }
      showStatus('<p>Đang cấp chứng chỉ…</p>', false);
      var done = loadJSON('de-progress-v1').done || [];
      var quiz = path.quiz;
      fetch('/api/certificate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name, email: email, level: lv, track: path.track,
          lessonsDone: done, quiz: { score: quiz.score, total: quiz.total }
        })
      })
        .then(function (r) { return r.json().then(function (d) { return { status: r.status, d: d }; }); })
        .then(function (res) {
          var d = res.d;
          if (!d.ok) {
            showStatus('<p><strong>Chưa cấp được chứng chỉ.</strong> '
              + esc(d.message || 'Hãy thử lại sau.') + '</p>', true);
            return;
          }
          var rec = {
            code: d.code, name: name, level: lv,
            levelName: LEVEL_NAMES[lv], track: path.track,
            score: quiz.score, total: quiz.total,
            date: d.issuedDate || new Date().toISOString().slice(0, 10)
          };
          var box = $('cert-result');
          box.innerHTML = certHTML(rec);
          box.hidden = false;
          var mailNote = {
            sent: 'Chứng chỉ đã gửi tới email của bạn.',
            not_configured: 'Hệ thống email đang được cấu hình — chứng chỉ của bạn vẫn có hiệu lực tại link xác minh trên; hãy lưu lại mã.',
            failed: 'Gửi email thất bại — chứng chỉ của bạn vẫn có hiệu lực tại link xác minh trên; hãy lưu lại mã.',
            already_issued: 'Bạn đã nhận chứng chỉ này trước đây — đây là mã gốc của bạn.'
          }[d.email_status] || '';
          showStatus('<p><strong>Đã cấp chứng chỉ ' + esc(d.code) + '.</strong> ' + esc(mailNote)
            + ' Xác minh tại: <a href="' + esc(d.verifyUrl) + '">' + esc(d.verifyUrl) + '</a></p>', false);
          var issue = $('cert-issue');
          if (issue) { issue.hidden = true; }
          box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        })
        .catch(function () {
          showStatus('<p><strong>Hệ thống cấp chứng chỉ chưa phản hồi.</strong> Máy chủ chứng chỉ '
            + 'hiện không chạy — điểm và tiến độ của bạn đã được lưu trên trình duyệt, hãy thử lại sau.</p>', true);
        });
    });
  }

  function init() {
    var params = new URLSearchParams(location.search);
    var id = (params.get('id') || '').trim();
    if (id) { verifyMode(id); return; }
    // Chỉ mở các trình độ mà trang đang cung cấp (option trong <select> do
    // _build.py sinh theo bài kiểm tra cuối cấp đã có — A1–C2).
    // Không tin ?level= mù: level không có trong select thì
    // dùng option đầu tiên.
    var select = $('cert-level');
    var offered = select
      ? Array.prototype.map.call(select.options, function (o) { return o.value; })
      : ['c1'];
    var level = (params.get('level') || '').toLowerCase();
    if (offered.indexOf(level) === -1) { level = offered[0] || 'c1'; }
    issueMode(level);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
