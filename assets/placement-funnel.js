/* assets/placement-funnel.js — Sau bài xếp lớp thì học gì tiếp?
   Đọc kết quả bài kiểm tra trình độ đã lưu trên trình duyệt của chính bạn
   (localStorage của tro-choi/english-level-check.html:
   "elc-last-cefr" / "elc-last-ielts" / "elc-last-toeic" / "elc-last-pte",
   mỗi khóa là {"label": "Level B1" | "IELTS 6.5" | "TOEIC 650" | "PTE 58",
   "date": "<ngày>"}), hoặc tham số URL ?level=B1 (cũng nhận ?ielts=6.5,
   ?toeic=650, ?pte=58), rồi gợi ý: cấp độ nên bắt đầu, bài học đầu tiên,
   mục tiêu học (lưu localStorage "de-goal-v1") và tin nhắn Zalo soạn sẵn
   để bạn tự sao chép gửi. Zalo không hỗ trợ điền sẵn nội dung tin nhắn qua
   liên kết zalo.me nên trang chỉ đưa tin nhắn để sao chép + liên kết mở
   Zalo — không bịa tham số text. Không gửi dữ liệu đi đâu.
   Trang cần có <div id="placement-funnel"></div> và nạp file này (defer). */
(function () {
  'use strict';

  var ZALO_URL = 'https://zalo.me/0902821991';
  var GOAL_KEY = 'de-goal-v1';
  var LEVEL_CHECK_URL = '/tro-choi/english-level-check.html';

  /* Bài học đầu tiên từng cấp, hai lộ trình (đường dẫn thật trong hoc/,
     khớp LESSON_ORDER của assets/progress.js). anchor = id mục cấp độ trên
     /lo-trinh.html (a1..c2 tổng quát, kingdom-a1..kingdom-c2 chuyên đề).
     Mục tiêu Kinh Thánh -> bài đầu lộ trình Kingdom English của cấp đó. */
  var LEVELS = {
    A1: { anchor: 'a1', first: '/hoc/a1/chao-hoi-gioi-thieu.html',
      firstTitle: 'A1 Bài 1: Chào hỏi và giới thiệu bản thân',
      kingdomAnchor: 'kingdom-a1',
      kingdomFirst: '/hoc/kingdom-a1/ka1-lesson-01-god-creates-the-world.html',
      kingdomTitle: 'Kingdom English A1 Bài 1: Đức Chúa Trời tạo dựng thế giới' },
    A2: { anchor: 'a2', first: '/hoc/a2/everyday-english.html',
      firstTitle: 'A2 Bài 1: Everyday English — Tiếng Anh hằng ngày',
      kingdomAnchor: 'kingdom-a2',
      kingdomFirst: '/hoc/kingdom-a2/ka2-lesson-01-daniel-in-babylon.html',
      kingdomTitle: 'Kingdom English A2 Bài 1: Đa-ni-ên ở Ba-by-lôn' },
    B1: { anchor: 'b1', first: '/hoc/b1-tong-quat/cong-viec-va-doi-song.html',
      firstTitle: 'B1 tổng quát Bài 1: Công việc và đời sống',
      kingdomAnchor: 'kingdom-b1',
      kingdomFirst: '/hoc/b1/b1-lesson-01-sermon-on-the-mount.html',
      kingdomTitle: 'Kingdom English B1 Bài 1: Bài Giảng Trên Núi' },
    B2: { anchor: 'b2', first: '/hoc/b2-tong-quat/su-nghiep-va-thang-tien.html',
      firstTitle: 'B2 tổng quát Bài 1: Sự nghiệp và thăng tiến',
      kingdomAnchor: 'kingdom-b2',
      kingdomFirst: '/hoc/b2/b2-lesson-01-living-as-exiles.html',
      kingdomTitle: 'Kingdom English B2 Bài 1: Sống Như Khách Lạ Trên Đất' },
    C1: { anchor: 'c1', first: '/hoc/c1/dam-phan-trong-cong-viec.html',
      firstTitle: 'C1 Bài 1: Đàm phán trong công việc',
      kingdomAnchor: 'kingdom-c1',
      kingdomFirst: '/hoc/kingdom-c1/kc1-lesson-01-the-gospel-of-the-kingdom.html',
      kingdomTitle: 'Kingdom English C1 Bài 1: Phúc Âm Của Vương Quốc' },
    C2: { anchor: 'c2', first: '/hoc/c2/viet-hoc-thuat-chinh-xac.html',
      firstTitle: 'C2 Bài 1: Viết học thuật chính xác',
      kingdomAnchor: 'kingdom-c2',
      kingdomFirst: '/hoc/kingdom-c2/kc2-lesson-01-translating-the-bible-precisely.html',
      kingdomTitle: 'Kingdom English C2 Bài 1: Dịch Kinh Thánh Chính Xác' }
  };
  var LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

  var GOALS = [
    { id: 'giao-tiep', label: 'Giao tiếp hằng ngày' },
    { id: 'ielts-toeic', label: 'Luyện thi IELTS / TOEIC' },
    { id: 'cong-viec', label: 'Công việc' },
    { id: 'du-hoc', label: 'Du học' },
    { id: 'kinh-thanh', label: 'Đọc Kinh Thánh bằng tiếng Anh' }
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* Quy đổi gần đúng điểm thi sang CEFR, CHỈ để gợi ý điểm bắt đầu học —
     không phải quy đổi chính thức của IELTS/ETS/Pearson. */
  function ieltsToCefr(v) {
    if (v < 3.5) { return 'A1'; }
    if (v < 4.5) { return 'A2'; }
    if (v < 5.5) { return 'B1'; }
    if (v < 7.0) { return 'B2'; }
    if (v < 8.0) { return 'C1'; }
    return 'C2';
  }
  function toeicToCefr(v) {
    if (v < 225) { return 'A1'; }
    if (v < 550) { return 'A2'; }
    if (v < 785) { return 'B1'; }
    if (v < 945) { return 'B2'; }
    return 'C1';
  }
  function pteToCefr(v) {
    if (v < 30) { return 'A2'; }
    if (v < 43) { return 'B1'; }
    if (v < 59) { return 'B2'; }
    if (v < 76) { return 'C1'; }
    return 'C2';
  }

  function storedResult(track) {
    try {
      var raw = localStorage.getItem('elc-last-' + track);
      if (!raw) { return null; }
      var data = JSON.parse(raw);
      if (!data || typeof data.label !== 'string') { return null; }
      return data;
    } catch (e) { return null; }
  }

  /* Trả về {level, source} hoặc null. Ưu tiên: URL ?level= → kết quả CEFR
     đã lưu → IELTS/TOEIC/PTE đã lưu (quy đổi gần đúng) → URL điểm thi. */
  function detectLevel() {
    var params;
    try { params = new URLSearchParams(location.search); }
    catch (e) { params = { get: function () { return null; } }; }

    var fromUrl = (params.get('level') || params.get('cefr') || '').toUpperCase();
    if (LEVELS[fromUrl]) {
      return { level: fromUrl, source: 'theo liên kết bạn vừa mở' };
    }

    var cefr = storedResult('cefr');
    if (cefr) {
      var m = cefr.label.match(/\b([ABC][12])\b/);
      if (m && LEVELS[m[1]]) {
        return { level: m[1],
          source: 'theo bài xếp lớp CEFR bạn đã làm' + (cefr.date ? ' ngày ' + cefr.date : '') };
      }
    }

    var tracks = [
      { id: 'ielts', name: 'IELTS', convert: ieltsToCefr },
      { id: 'toeic', name: 'TOEIC', convert: toeicToCefr },
      { id: 'pte', name: 'PTE', convert: pteToCefr }
    ];
    for (var i = 0; i < tracks.length; i++) {
      var res = storedResult(tracks[i].id);
      if (res) {
        var num = parseFloat((res.label.match(/[\d.]+/) || [])[0]);
        if (!isNaN(num)) {
          return { level: tracks[i].convert(num),
            source: 'quy đổi gần đúng từ kết quả ' + res.label
              + (res.date ? ' ngày ' + res.date : '')
              + ' — chỉ để gợi ý điểm bắt đầu, không phải quy đổi chính thức' };
        }
      }
    }
    for (var j = 0; j < tracks.length; j++) {
      var v = parseFloat(params.get(tracks[j].id));
      if (!isNaN(v)) {
        return { level: tracks[j].convert(v),
          source: 'quy đổi gần đúng từ điểm ' + tracks[j].name + ' ' + v
            + ' trên liên kết — chỉ để gợi ý điểm bắt đầu' };
      }
    }
    return null;
  }

  function loadGoal() {
    try {
      var g = localStorage.getItem(GOAL_KEY);
      for (var i = 0; i < GOALS.length; i++) {
        if (GOALS[i].id === g) { return GOALS[i]; }
      }
    } catch (e) { /* bộ nhớ bị chặn: coi như chưa chọn */ }
    return null;
  }

  function saveGoal(id) {
    try { localStorage.setItem(GOAL_KEY, id); }
    catch (e) { /* không lưu được thì lựa chọn vẫn dùng trong phiên này */ }
  }

  function buildMessage(level, goal) {
    var parts = ['Chào David, em vừa làm bài xếp lớp trên David English.'];
    if (level) { parts.push('Kết quả ước lượng của em khoảng ' + level + '.'); }
    else { parts.push('Em chưa làm bài xếp lớp, nhờ David tư vấn điểm bắt đầu.'); }
    if (goal) { parts.push('Mục tiêu của em: ' + goal.label.toLowerCase() + '.'); }
    parts.push('Em muốn đăng ký học thử miễn phí 2 buổi × 60 phút qua Zoom. '
      + 'David cho em xin lịch trống nhé. Cảm ơn David!');
    return parts.join(' ');
  }

  function renderInto(box) {
    var detected = detectLevel();
    var level = detected ? detected.level : null;
    var goal = loadGoal();

    box.innerHTML =
      '<h2>Bước tiếp theo của bạn</h2>'
      + '<div class="de-funnel-level"></div>'
      + '<fieldset class="de-funnel-goals"><legend>Mục tiêu học của bạn là gì?</legend>'
      + GOALS.map(function (g) {
          return '<label><input type="radio" name="de-goal" value="' + esc(g.id) + '"'
            + (goal && goal.id === g.id ? ' checked' : '') + '> ' + esc(g.label) + '</label>';
        }).join('')
      + '</fieldset>'
      + '<p><label>Tin nhắn soạn sẵn — sao chép rồi dán vào Zalo:'
      + '<textarea class="de-funnel-message" rows="4" readonly></textarea></label></p>'
      + '<p><button type="button" class="btn btn-ghost de-funnel-copy">Sao chép tin nhắn</button> '
      + '<a class="btn btn-highlight" href="' + ZALO_URL + '" target="_blank" rel="noopener">'
      + 'Mở Zalo của David · 0902821991</a></p>'
      + '<p class="de-funnel-status muted" role="status" aria-live="polite"></p>'
      + '<p class="muted">Học thử miễn phí 2 buổi × 60 phút qua Zoom, học 1 kèm 1 '
      + 'với David. Zalo không cho điền sẵn nội dung tin nhắn qua liên kết, nên '
      + 'bạn sao chép tin nhắn ở trên rồi dán vào cuộc trò chuyện. Mục tiêu học '
      + 'chỉ lưu trên trình duyệt của bạn.</p>';

    var levelBox = box.querySelector('.de-funnel-level');
    var messageEl = box.querySelector('.de-funnel-message');
    var status = box.querySelector('.de-funnel-status');

    function renderLevel() {
      if (!level) {
        levelBox.innerHTML =
          '<p>Bạn chưa có kết quả xếp lớp trên trình duyệt này. Hãy làm bài '
          + 'kiểm tra trình độ trước (khoảng 15 phút) để biết nên bắt đầu ở cấp nào:</p>'
          + '<p><a class="btn btn-primary" href="' + LEVEL_CHECK_URL + '">Làm bài xếp lớp</a></p>'
          + '<p class="muted">Đã biết trình độ của mình? Chọn cấp độ để xem bài học đầu tiên:</p>'
          + levelSelectHtml('');
        wireLevelSelect();
        return;
      }
      var info = LEVELS[level];
      var kingdom = goal && goal.id === 'kinh-thanh';
      var first = kingdom ? info.kingdomFirst : info.first;
      var firstTitle = kingdom ? info.kingdomTitle : info.firstTitle;
      var anchor = kingdom ? info.kingdomAnchor : info.anchor;
      levelBox.innerHTML =
        '<p>Trình độ ước lượng của bạn: <strong>' + esc(level) + '</strong> '
        + '<span class="muted">(' + esc(detected && detected.source ? detected.source : 'theo lựa chọn của bạn') + ')</span></p>'
        + '<p><strong>Lộ trình gợi ý cho bạn:</strong></p>'
        + '<ol class="de-funnel-path">'
        + '<li>Bắt đầu ngay: <a href="' + esc(first) + '"><strong>'
        + esc(firstTitle) + '</strong></a>'
        + (kingdom ? ' <span class="muted">(lộ trình Kingdom English theo chủ đề Kinh Thánh)</span>' : '')
        + '</li>'
        + '<li>Học theo thứ tự: <a href="/lo-trinh.html#' + esc(anchor)
        + '">lộ trình cấp ' + esc(level) + '</a> — làm lần lượt từng bài, '
        + 'đừng nhảy cóc; cuối cấp có bài kiểm tra và chứng chỉ.</li>'
        + '<li>Luyện nói mỗi ngày 10 phút: <a href="/ky-nang/luyen-noi.html">'
        + 'luyện nói shadowing</a> — chọn bài gần cấp ' + esc(level)
        + ', nghe giọng mẫu, ghi âm và so sánh ngay trên trình duyệt.</li>'
        + '</ol>'
        + '<p><a href="' + LEVEL_CHECK_URL + '">Làm lại bài xếp lớp</a></p>'
        + '<p class="muted">Kết quả là khoảng ước lượng, không phải chứng chỉ chính thức. '
        + 'Thấy cấp này chưa đúng với bạn? Chọn lại:</p>'
        + levelSelectHtml(level);
      wireLevelSelect();
    }

    function levelSelectHtml(selected) {
      return '<p><label>Cấp độ bắt đầu <select class="de-funnel-level-select">'
        + '<option value="">— Chọn cấp độ —</option>'
        + LEVEL_ORDER.map(function (lv) {
            return '<option value="' + lv + '"' + (lv === selected ? ' selected' : '')
              + '>' + lv + '</option>';
          }).join('')
        + '</select></label></p>';
    }

    function wireLevelSelect() {
      var sel = levelBox.querySelector('.de-funnel-level-select');
      if (!sel) { return; }
      sel.addEventListener('change', function () {
        if (LEVELS[sel.value]) {
          level = sel.value;
          detected = { level: level, source: 'theo lựa chọn của bạn' };
          renderLevel();
          renderMessage();
        }
      });
    }

    function renderMessage() {
      messageEl.value = buildMessage(level, goal);
    }

    box.querySelectorAll('input[name="de-goal"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        for (var i = 0; i < GOALS.length; i++) {
          if (GOALS[i].id === radio.value) { goal = GOALS[i]; break; }
        }
        saveGoal(radio.value);
        renderLevel();
        renderMessage();
        status.textContent = 'Đã lưu mục tiêu: ' + goal.label
          + ' (chỉ trên trình duyệt của bạn).';
      });
    });

    box.querySelector('.de-funnel-copy').addEventListener('click', function () {
      function done() {
        status.textContent = 'Đã sao chép. Bấm “Mở Zalo của David” rồi dán tin nhắn vào.';
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(messageEl.value).then(done, function () {
          messageEl.select();
          status.textContent = 'Không sao chép tự động được — tin nhắn đã được chọn, hãy bấm Ctrl+C (hoặc nhấn giữ để sao chép).';
        });
      } else {
        messageEl.select();
        status.textContent = 'Tin nhắn đã được chọn — hãy bấm Ctrl+C (hoặc nhấn giữ để sao chép), rồi dán vào Zalo.';
      }
    });

    renderLevel();
    renderMessage();
  }

  /* Kiểu dáng tự chứa, phạm vi #placement-funnel: trang bài kiểm tra dùng
     CSS game riêng (không có .btn của style.css) nên khối này tự mang
     kiểu của nó, không phá bố cục trang nào. */
  function injectStyles() {
    if (document.getElementById('de-funnel-style')) { return; }
    var st = document.createElement('style');
    st.id = 'de-funnel-style';
    st.textContent =
      '#placement-funnel{margin:24px auto;max-width:960px;padding:20px;'
      + 'border:1px solid #cfe3de;border-radius:14px;background:#fff;'
      + 'color:#1d2733;line-height:1.55;text-align:left}'
      + '#placement-funnel h2{margin:0 0 10px;color:#093f3c}'
      + '#placement-funnel .muted{color:#5b6b66}'
      + '#placement-funnel fieldset{border:1px solid #cfe3de;border-radius:10px;'
      + 'margin:14px 0;padding:12px 16px}'
      + '#placement-funnel fieldset label{display:block;margin:6px 0;cursor:pointer}'
      + '#placement-funnel textarea{width:100%;box-sizing:border-box;margin-top:6px;'
      + 'padding:10px;border:1px solid #b9d2cb;border-radius:10px;font:inherit}'
      + '#placement-funnel select{font:inherit;padding:6px 8px;border-radius:8px;'
      + 'border:1px solid #b9d2cb}'
      + '#placement-funnel .btn{display:inline-block;padding:10px 16px;'
      + 'border-radius:9px;border:1px solid #0d5c57;background:#0d5c57;color:#fff;'
      + 'font-weight:700;text-decoration:none;cursor:pointer;font:inherit}'
      + '#placement-funnel .btn-ghost{background:#fff;color:#0d5c57}'
      + '#placement-funnel .btn-highlight{background:#ffd166;border-color:#ffd166;color:#093f3c}';
    document.head.appendChild(st);
  }

  function init() {
    injectStyles();
    var boxes = [];
    var byId = document.getElementById('placement-funnel');
    if (byId) { boxes.push(byId); }
    document.querySelectorAll('.placement-funnel').forEach(function (el) {
      if (boxes.indexOf(el) === -1) { boxes.push(el); }
    });
    boxes.forEach(renderInto);
  }

  /* Trang bài kiểm tra vẽ màn hình kết quả bằng JS và chỉ lưu kết quả khi
     làm xong, nên sau khi hiện kết quả hãy gọi lại
     window.DEPlacementFunnel.render() để khối này đọc kết quả mới nhất. */
  window.DEPlacementFunnel = { render: init };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
