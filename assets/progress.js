/* assets/progress.js — Tiến độ học của David English.
   Lưu trên chính trình duyệt của bạn (localStorage), không cần tài khoản,
   không gửi gì về máy chủ. Khóa dùng chung với trang flashcards:
   localStorage "de-progress-v1" = {"done": [đường dẫn trang bài học],
   "words": {"<từ>": {"known": true/false, "lesson": "<đường dẫn>",
   "level": "a1"|"a2"|"b1"|"b2"}}, "streak": {"last": "YYYY-MM-DD",
   "days": <số nguyên>}}.
   Trang bài học nào cũng có nút "Đánh dấu đã học xong" (data-de-done);
   hộp "Tiến độ của bạn" (data-de-progress-box) trên trang chủ và trang
   /trinh-do/ được điền hoàn toàn bằng JS từ dữ liệu này. */
(function () {
  'use strict';

  var KEY = 'de-progress-v1';

  /* Thứ tự học thật, theo cấp và hai lộ trình (tổng quát rồi Kingdom):
     A1 10+10 → A2 10+10 → B1 8+12 → B2 8+6 → C1 8+8 → C2 8+8 (106 bài). */
  var LESSON_ORDER = [
    { path: '/hoc/a1/chao-hoi-gioi-thieu.html', title: 'Chào hỏi và giới thiệu bản thân', level: 'a1' },
    { path: '/hoc/a1/so-dem-ngay-gio.html', title: 'Số đếm, ngày và giờ', level: 'a1' },
    { path: '/hoc/a1/gia-dinh-cua-toi.html', title: 'Gia đình của tôi — My Family', level: 'a1' },
    { path: '/hoc/a1/mon-an-va-do-uong.html', title: 'Món ăn và đồ uống — Food and Drink', level: 'a1' },
    { path: '/hoc/a1/nha-cua-toi.html', title: 'Nhà của tôi — My Home', level: 'a1' },
    { path: '/hoc/a1/mao-tu-va-so-nhieu.html', title: 'Mạo từ và số nhiều — Articles and Plurals', level: 'a1' },
    { path: '/hoc/a1/kha-nang-voi-can.html', title: 'Khả năng với can — Abilities with Can', level: 'a1' },
    { path: '/hoc/a1/hanh-dong-dang-dien-ra.html', title: 'Hành động đang diễn ra — Present Continuous', level: 'a1' },
    { path: '/hoc/a1/thoi-quen-hang-ngay.html', title: 'Thói quen hằng ngày — Daily Routine', level: 'a1' },
    { path: '/hoc/a1/cong-viec-va-nghe-nghiep.html', title: 'Công việc và nghề nghiệp — Jobs', level: 'a1' },
    { path: '/hoc/kingdom-a1/ka1-lesson-01-god-creates-the-world.html', title: 'Bài 1: Đức Chúa Trời tạo dựng thế giới', level: 'a1' },
    { path: '/hoc/kingdom-a1/ka1-lesson-02-adam-and-eve-in-the-garden.html', title: 'Bài 2: A-đam và Ê-va trong vườn', level: 'a1' },
    { path: '/hoc/kingdom-a1/ka1-lesson-03-noah-and-the-big-boat.html', title: 'Bài 3: Nô-ê và chiếc thuyền lớn', level: 'a1' },
    { path: '/hoc/kingdom-a1/ka1-lesson-04-abraham-trusts-god.html', title: 'Bài 4: Áp-ra-ham tin cậy Đức Chúa Trời', level: 'a1' },
    { path: '/hoc/kingdom-a1/ka1-lesson-05-joseph-and-his-brothers.html', title: 'Bài 5: Giô-sép và các anh em', level: 'a1' },
    { path: '/hoc/kingdom-a1/ka1-lesson-06-moses-and-the-burning-bush.html', title: 'Bài 6: Môi-se và bụi gai cháy', level: 'a1' },
    { path: '/hoc/kingdom-a1/ka1-lesson-07-god-gives-the-ten-words.html', title: 'Bài 7: Đức Chúa Trời ban Mười Điều Răn', level: 'a1' },
    { path: '/hoc/kingdom-a1/ka1-lesson-08-ruth-stays-with-naomi.html', title: 'Bài 8: Ru-tơ ở lại với Na-ô-mi', level: 'a1' },
    { path: '/hoc/kingdom-a1/ka1-lesson-09-a-baby-in-bethlehem.html', title: 'Bài 9: Một em bé ở Bết-lê-hem', level: 'a1' },
    { path: '/hoc/kingdom-a1/ka1-lesson-10-jesus-calls-his-friends.html', title: 'Bài 10: Chúa Giê-xu gọi các bạn của Ngài', level: 'a1' },
    { path: '/hoc/a2/everyday-english.html', title: 'Everyday English — Tiếng Anh hằng ngày', level: 'a2' },
    { path: '/hoc/a2/mua-sam-hoi-gia.html', title: 'Đi mua sắm và hỏi giá', level: 'a2' },
    { path: '/hoc/a2/du-lich-va-ky-nghi.html', title: 'Du lịch và kỳ nghỉ — Travel and Holidays', level: 'a2' },
    { path: '/hoc/a2/suc-khoe-va-co-the.html', title: 'Sức khỏe và cơ thể — Health and Body', level: 'a2' },
    { path: '/hoc/a2/thoi-tiet-va-mua.html', title: 'Thời tiết và các mùa — Weather and Seasons', level: 'a2' },
    { path: '/hoc/a2/ke-chuyen-qua-khu.html', title: 'Kể chuyện quá khứ — Past Simple Stories', level: 'a2' },
    { path: '/hoc/a2/so-sanh-hon-va-nhat.html', title: 'So sánh hơn và nhất — Comparatives and Superlatives', level: 'a2' },
    { path: '/hoc/a2/ke-hoach-tuong-lai.html', title: 'Kế hoạch tương lai — Going to and Will', level: 'a2' },
    { path: '/hoc/a2/trai-nghiem-da-tung.html', title: 'Trải nghiệm đã từng — Present Perfect: Ever and Never', level: 'a2' },
    { path: '/hoc/a2/luat-le-va-loi-khuyen.html', title: 'Luật lệ và lời khuyên — Must, Have to, Should', level: 'a2' },
    { path: '/hoc/kingdom-a2/ka2-lesson-01-daniel-in-babylon.html', title: 'Bài 1: Đa-ni-ên ở Ba-by-lôn', level: 'a2' },
    { path: '/hoc/kingdom-a2/ka2-lesson-02-esther-saves-her-people.html', title: 'Bài 2: Ê-xơ-tê cứu dân mình', level: 'a2' },
    { path: '/hoc/kingdom-a2/ka2-lesson-03-jonah-runs-away.html', title: 'Bài 3: Giô-na chạy trốn', level: 'a2' },
    { path: '/hoc/kingdom-a2/ka2-lesson-04-jesus-heals-a-blind-man.html', title: 'Bài 4: Chúa Giê-xu chữa người mù', level: 'a2' },
    { path: '/hoc/kingdom-a2/ka2-lesson-05-the-good-samaritan.html', title: 'Bài 5: Người Sa-ma-ri nhân lành', level: 'a2' },
    { path: '/hoc/kingdom-a2/ka2-lesson-06-jesus-feeds-five-thousand.html', title: 'Bài 6: Chúa Giê-xu nuôi năm ngàn người', level: 'a2' },
    { path: '/hoc/kingdom-a2/ka2-lesson-07-zacchaeus-changes.html', title: 'Bài 7: Xa-chê thay đổi', level: 'a2' },
    { path: '/hoc/kingdom-a2/ka2-lesson-08-jesus-walks-on-water.html', title: 'Bài 8: Chúa Giê-xu đi trên mặt nước', level: 'a2' },
    { path: '/hoc/kingdom-a2/ka2-lesson-09-the-empty-tomb.html', title: 'Bài 9: Ngôi mộ trống', level: 'a2' },
    { path: '/hoc/kingdom-a2/ka2-lesson-10-the-church-begins.html', title: 'Bài 10: Hội thánh bắt đầu', level: 'a2' },
    { path: '/hoc/b1-tong-quat/cong-viec-va-doi-song.html', title: 'Công việc và đời sống', level: 'b1' },
    { path: '/hoc/b1-tong-quat/du-lich-tu-tuc.html', title: 'Du lịch tự túc', level: 'b1' },
    { path: '/hoc/b1-tong-quat/suc-khoe-va-thoi-quen.html', title: 'Sức khỏe và thói quen', level: 'b1' },
    { path: '/hoc/b1-tong-quat/tien-bac-hang-ngay.html', title: 'Tiền bạc hằng ngày', level: 'b1' },
    { path: '/hoc/b1-tong-quat/cong-nghe-va-mang-xa-hoi.html', title: 'Công nghệ và mạng xã hội', level: 'b1' },
    { path: '/hoc/b1-tong-quat/ke-chuyen-hap-dan.html', title: 'Kể chuyện hấp dẫn', level: 'b1' },
    { path: '/hoc/b1-tong-quat/moi-truong-song.html', title: 'Môi trường sống', level: 'b1' },
    { path: '/hoc/b1-tong-quat/on-tap-thuyet-trinh-b1.html', title: 'Ôn tập và thuyết trình B1', level: 'b1' },
    { path: '/hoc/b1/b1-lesson-01-sermon-on-the-mount.html', title: 'Bài 1: Bài Giảng Trên Núi', level: 'b1' },
    { path: '/hoc/b1/b1-lesson-02-life-of-david.html', title: 'Bài 2: Cuộc Đời Đa-vít', level: 'b1' },
    { path: '/hoc/b1/b1-lesson-03-prophets-isaiah.html', title: 'Bài 3: Các Tiên Tri: Ê-sai', level: 'b1' },
    { path: '/hoc/b1/b1-lesson-04-wisdom-proverbs-psalms.html', title: 'Bài 4: Sự Khôn Ngoan: Châm Ngôn & Thi Thiên', level: 'b1' },
    { path: '/hoc/b1/b1-lesson-05-romans-justification.html', title: 'Bài 5: Rô-ma: Được Xưng Công Chính Bởi Đức Tin', level: 'b1' },
    { path: '/hoc/b1/b1-lesson-06-parables-kingdom.html', title: 'Bài 6: Các Dụ Ngôn Về Nước Thiên Đàng', level: 'b1' },
    { path: '/hoc/b1/b1-lesson-07-holy-spirit-acts.html', title: 'Bài 7: Đức Thánh Linh Trong Sách Công Vụ Các Sứ Đồ', level: 'b1' },
    { path: '/hoc/b1/b1-lesson-08-prayer-worship.html', title: 'Bài 8: Cầu Nguyện Và Thờ Phượng', level: 'b1' },
    { path: '/hoc/b1/b1-lesson-09-church-one-body.html', title: 'Bài 9: Hội Thánh: Một Thân Thể', level: 'b1' },
    { path: '/hoc/b1/b1-lesson-10-money-work-contentment.html', title: 'Bài 10: Tiền Bạc, Công Việc & Sự Thỏa Lòng', level: 'b1' },
    { path: '/hoc/b1/b1-lesson-11-mission-nations.html', title: 'Bài 11: Sứ Mạng Đến Với Muôn Dân', level: 'b1' },
    { path: '/hoc/b1/b1-lesson-12-revelation-hope.html', title: 'Bài 12: Khải Huyền và Hy Vọng Sống Động — Ôn Tập Tổng Kết', level: 'b1' },
    { path: '/hoc/b2-tong-quat/su-nghiep-va-thang-tien.html', title: 'Sự nghiệp và thăng tiến', level: 'b2' },
    { path: '/hoc/b2-tong-quat/tranh-luan-va-y-kien.html', title: 'Tranh luận và ý kiến', level: 'b2' },
    { path: '/hoc/b2-tong-quat/khoa-hoc-va-doi-song.html', title: 'Khoa học và đời sống', level: 'b2' },
    { path: '/hoc/b2-tong-quat/truyen-thong-va-tin-tuc.html', title: 'Truyền thông và tin tức', level: 'b2' },
    { path: '/hoc/b2-tong-quat/quan-he-va-xa-hoi.html', title: 'Quan hệ và xã hội', level: 'b2' },
    { path: '/hoc/b2-tong-quat/uoc-mo-va-dieu-kien.html', title: 'Ước mơ và điều kiện', level: 'b2' },
    { path: '/hoc/b2-tong-quat/kinh-doanh-va-khoi-nghiep.html', title: 'Kinh doanh và khởi nghiệp', level: 'b2' },
    { path: '/hoc/b2-tong-quat/on-tap-thuyet-trinh-b2.html', title: 'Ôn tập và thuyết trình B2', level: 'b2' },
    { path: '/hoc/b2/b2-lesson-01-living-as-exiles.html', title: 'Bài 1: Sống Như Khách Lạ Trên Đất', level: 'b2' },
    { path: '/hoc/b2/b2-lesson-02-suffering-and-hope.html', title: 'Bài 2: Đau Khổ và Hy Vọng', level: 'b2' },
    { path: '/hoc/b2/b2-lesson-03-wisdom-for-decisions.html', title: 'Bài 3: Sự Khôn Ngoan Cho Quyết Định', level: 'b2' },
    { path: '/hoc/b2/b2-lesson-04-the-christian-mind.html', title: 'Bài 4: Tâm Trí Của Cơ Đốc Nhân', level: 'b2' },
    { path: '/hoc/b2/b2-lesson-05-leadership-and-serving.html', title: 'Bài 5: Lãnh Đạo và Phục Vụ', level: 'b2' },
    { path: '/hoc/b2/b2-lesson-06-evangelism-in-a-pluralist-world.html', title: 'Bài 6: Truyền Giáo Trong Thế Giới Đa Nguyên', level: 'b2' },
    { path: '/hoc/c1/dam-phan-trong-cong-viec.html', title: 'Đàm phán trong công việc', level: 'c1' },
    { path: '/hoc/c1/dan-dat-cuoc-hop.html', title: 'Dẫn dắt cuộc họp', level: 'c1' },
    { path: '/hoc/c1/doc-so-lieu-va-xu-huong.html', title: 'Đọc số liệu và xu hướng', level: 'c1' },
    { path: '/hoc/c1/thuyet-phuc-va-tranh-luan.html', title: 'Thuyết phục và tranh luận', level: 'c1' },
    { path: '/hoc/c1/thay-doi-trong-cong-ty.html', title: 'Thay đổi trong công ty', level: 'c1' },
    { path: '/hoc/c1/van-hoa-va-truyen-thong.html', title: 'Văn hóa và truyền thông', level: 'c1' },
    { path: '/hoc/c1/tien-bac-va-tuong-lai.html', title: 'Tiền bạc và tương lai', level: 'c1' },
    { path: '/hoc/c1/on-tap-thuyet-trinh-cuoi-cap.html', title: 'Ôn tập + thuyết trình cuối cấp', level: 'c1' },
    { path: '/hoc/kingdom-c1/kc1-lesson-01-the-gospel-of-the-kingdom.html', title: 'Bài 1: Phúc Âm Của Vương Quốc', level: 'c1' },
    { path: '/hoc/kingdom-c1/kc1-lesson-02-covenant-and-promise.html', title: 'Bài 2: Giao Ước Và Lời Hứa', level: 'c1' },
    { path: '/hoc/kingdom-c1/kc1-lesson-03-the-cross-and-resurrection.html', title: 'Bài 3: Thập Tự Giá Và Sự Sống Lại', level: 'c1' },
    { path: '/hoc/kingdom-c1/kc1-lesson-04-the-holy-spirit-and-sanctification.html', title: 'Bài 4: Đức Thánh Linh Và Sự Thánh Hoá', level: 'c1' },
    { path: '/hoc/kingdom-c1/kc1-lesson-05-reading-the-psalms-well.html', title: 'Bài 5: Đọc Thi Thiên Cho Đúng', level: 'c1' },
    { path: '/hoc/kingdom-c1/kc1-lesson-06-faith-and-works.html', title: 'Bài 6: Đức Tin Và Việc Làm', level: 'c1' },
    { path: '/hoc/kingdom-c1/kc1-lesson-07-the-church-and-culture.html', title: 'Bài 7: Hội Thánh Và Văn Hoá', level: 'c1' },
    { path: '/hoc/kingdom-c1/kc1-lesson-08-hope-and-new-creation.html', title: 'Bài 8: Hy Vọng Và Sự Sáng Tạo Mới', level: 'c1' },
    { path: '/hoc/c2/viet-hoc-thuat-chinh-xac.html', title: 'Viết học thuật chính xác', level: 'c2' },
    { path: '/hoc/c2/tranh-luan-tinh-te.html', title: 'Tranh luận tinh tế', level: 'c2' },
    { path: '/hoc/c2/hai-huoc-cham-biem-va-ham-y.html', title: 'Hài hước, châm biếm và hàm ý', level: 'c2' },
    { path: '/hoc/c2/nghien-cuu-va-bang-chung.html', title: 'Nghiên cứu và bằng chứng', level: 'c2' },
    { path: '/hoc/c2/dam-phan-cap-cao.html', title: 'Đàm phán cấp cao', level: 'c2' },
    { path: '/hoc/c2/dien-thuyet-truoc-dam-dong.html', title: 'Diễn thuyết trước đám đông', level: 'c2' },
    { path: '/hoc/c2/van-ban-phuc-tap.html', title: 'Văn bản phức tạp', level: 'c2' },
    { path: '/hoc/c2/on-tap-bai-noi-cuoi-cap.html', title: 'Ôn tập và bài nói cuối cấp', level: 'c2' },
    { path: '/hoc/kingdom-c2/kc2-lesson-01-translating-the-bible-precisely.html', title: 'Bài 1: Dịch Kinh Thánh Chính Xác', level: 'c2' },
    { path: '/hoc/kingdom-c2/kc2-lesson-02-apologetics-with-gentleness.html', title: 'Bài 2: Biện Giáo Với Sự Nhu Mì', level: 'c2' },
    { path: '/hoc/kingdom-c2/kc2-lesson-03-preaching-expository-sermons.html', title: 'Bài 3: Giảng Giải Kinh', level: 'c2' },
    { path: '/hoc/kingdom-c2/kc2-lesson-04-theology-of-suffering-revisited.html', title: 'Bài 4: Thần Học Về Sự Đau Khổ — Nhìn Lại', level: 'c2' },
    { path: '/hoc/kingdom-c2/kc2-lesson-05-ethics-in-a-plural-age.html', title: 'Bài 5: Đạo Đức Trong Thời Đại Đa Nguyên', level: 'c2' },
    { path: '/hoc/kingdom-c2/kc2-lesson-06-poetry-and-prophecy.html', title: 'Bài 6: Thơ Ca Và Lời Tiên Tri', level: 'c2' },
    { path: '/hoc/kingdom-c2/kc2-lesson-07-church-history-in-english.html', title: 'Bài 7: Lịch Sử Hội Thánh Bằng Tiếng Anh', level: 'c2' },
    { path: '/hoc/kingdom-c2/kc2-lesson-08-capstone-teaching-the-faith.html', title: 'Bài 8: Tổng Kết — Dạy Đức Tin Cho Người Khác', level: 'c2' }
  ];
  var TOTAL = LESSON_ORDER.length; /* 106 */
  var LEVEL_TOTALS = { a1: 20, a2: 20, b1: 20, b2: 14, c1: 16, c2: 16 };
  /* Mỗi cấp có hai lộ trình; chứng chỉ tính theo MỘT lộ trình (không cộng
     dồn), nên tiến độ và bài tiếp theo phải tính theo từng lộ trình:
     tổng quát 10/10/8/8/8/8 = 52, Kingdom 10/10/12/6/8/8 = 54. */
  var LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
  var TRACK_TOTALS = {
    a1: { general: 10, kingdom: 10 }, a2: { general: 10, kingdom: 10 },
    b1: { general: 8, kingdom: 12 }, b2: { general: 8, kingdom: 6 },
    c1: { general: 8, kingdom: 8 }, c2: { general: 8, kingdom: 8 }
  };

  /* Kingdom: /hoc/kingdom-<cấp>/… và B1/B2 gốc /hoc/b1|b2/… (bài tổng quát
     B1/B2 nằm ở /hoc/b1-tong-quat/ và /hoc/b2-tong-quat/). */
  function trackOf(lesson) {
    return (lesson.path.indexOf('/hoc/kingdom-') === 0 ||
            lesson.path.indexOf('/hoc/b1/') === 0 ||
            lesson.path.indexOf('/hoc/b2/') === 0) ? 'kingdom' : 'general';
  }

  function perLevelTrack(done) {
    var out = {};
    LEVELS.forEach(function (lv) { out[lv] = { general: 0, kingdom: 0 }; });
    LESSON_ORDER.forEach(function (lesson) {
      if (done.indexOf(lesson.path) !== -1) {
        out[lesson.level][trackOf(lesson)] += 1;
      }
    });
    return out;
  }

  function emptyState() {
    return { done: [], words: {}, streak: { last: null, days: 0 } };
  }

  /* Di chuyển 2026-12-11: bài học chuyển /trinh-do/<lv>/<slug>.html ->
     /hoc/<lv>/<slug>.html. Đổi đường dẫn cũ đã lưu một lần để không mất
     tiến độ của người dùng cũ (done + lesson của từng từ). */
  function migrateLessonPath(path) {
    if (typeof path !== 'string') { return path; }
    if (path.indexOf('/trinh-do/a1/') === 0 || path.indexOf('/trinh-do/a2/') === 0 ||
        path.indexOf('/trinh-do/b1/') === 0 || path.indexOf('/trinh-do/b2/') === 0) {
      return '/hoc/' + path.slice('/trinh-do/'.length);
    }
    return path;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) { return emptyState(); }
      var data = JSON.parse(raw);
      if (!data || typeof data !== 'object') { return emptyState(); }
      var state = {
        done: Array.isArray(data.done) ? data.done.filter(function (p) { return typeof p === 'string'; }) : [],
        words: (data.words && typeof data.words === 'object') ? data.words : {},
        streak: (data.streak && typeof data.streak === 'object')
          ? { last: typeof data.streak.last === 'string' ? data.streak.last : null,
              days: parseInt(data.streak.days, 10) || 0 }
          : { last: null, days: 0 }
      };
      var changed = false;
      state.done = state.done.map(function (p) {
        var q = migrateLessonPath(p);
        if (q !== p) { changed = true; }
        return q;
      }).filter(function (p, i, a) { return a.indexOf(p) === i; });
      Object.keys(state.words).forEach(function (k) {
        var w = state.words[k];
        if (w && typeof w.lesson === 'string') {
          var q = migrateLessonPath(w.lesson);
          if (q !== w.lesson) { w.lesson = q; changed = true; }
        }
      });
      if (changed) { save(state); }
      return state;
    } catch (e) {
      return emptyState();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) { /* Bộ nhớ đầy hoặc bị chặn: tiến độ chỉ không lưu được. */ }
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function todayStr(offsetDays) {
    var d = new Date();
    if (offsetDays) { d.setDate(d.getDate() + offsetDays); }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function isDone(path) {
    return load().done.indexOf(path) !== -1;
  }

  /* Cập nhật chuỗi ngày học: hôm nay đã tính rồi thì giữ nguyên; hôm qua
     có học thì +1; bỏ cách ngày thì tính lại từ 1. Trả về số ngày. */
  function touchStreak() {
    var state = load();
    var today = todayStr(0);
    if (state.streak.last === today) { return state.streak.days; }
    if (state.streak.last === todayStr(-1)) {
      state.streak.days = (state.streak.days || 0) + 1;
    } else {
      state.streak.days = 1;
    }
    state.streak.last = today;
    save(state);
    return state.streak.days;
  }

  function toggleDone(path) {
    var state = load();
    var i = state.done.indexOf(path);
    var nowDone;
    if (i === -1) {
      state.done.push(path);
      nowDone = true;
    } else {
      state.done.splice(i, 1);
      nowDone = false;
    }
    save(state);
    if (nowDone) { touchStreak(); }
    refreshUI();
    return nowDone;
  }

  /* Bài tiếp theo theo MỘT lộ trình mỗi cấp (không bắt học cả hai):
     - neo vào cấp của bài vừa đánh dấu xong gần nhất (cuối mảng done),
       đi lên các cấp trên rồi mới vòng xuống cấp dưới; chưa học gì thì A1;
     - trong một cấp: lộ trình đã bắt đầu mà chưa xong thì học tiếp lộ
       trình đó (cả hai đều dở thì lộ trình làm nhiều bài hơn, hòa thì
       tổng quát); chưa bắt đầu lộ trình nào thì tổng quát trước;
     - một lộ trình của cấp đã xong thì sang cấp kế, không quay lại bắt
       học lộ trình còn lại của cấp đó;
     - xong một lộ trình ở mọi cấp (52 hoặc 54 bài) thì trả null. */
  function nextLesson() {
    var state = load();
    var done = state.done;
    var counts = perLevelTrack(done);
    var start = 0;
    for (var i = done.length - 1; i >= 0; i--) {
      var anchor = null;
      for (var j = 0; j < LESSON_ORDER.length; j++) {
        if (LESSON_ORDER[j].path === done[i]) { anchor = LESSON_ORDER[j]; break; }
      }
      if (anchor) { start = LEVELS.indexOf(anchor.level); break; }
    }
    for (var k = 0; k < LEVELS.length; k++) {
      var lv = LEVELS[(start + k) % LEVELS.length];
      var c = counts[lv], t = TRACK_TOTALS[lv];
      if (c.general >= t.general || c.kingdom >= t.kingdom) { continue; }
      var track;
      if (c.general > 0 && c.kingdom > 0) {
        track = c.kingdom > c.general ? 'kingdom' : 'general';
      } else if (c.kingdom > 0) {
        track = 'kingdom';
      } else {
        track = 'general'; /* chưa bắt đầu, hoặc đang dở tổng quát */
      }
      for (var m = 0; m < LESSON_ORDER.length; m++) {
        var lesson = LESSON_ORDER[m];
        if (lesson.level === lv && trackOf(lesson) === track &&
            done.indexOf(lesson.path) === -1) {
          return lesson;
        }
      }
    }
    return null;
  }

  function getStats() {
    var state = load();
    var perLevel = { a1: 0, a2: 0, b1: 0, b2: 0, c1: 0, c2: 0 };
    var totalDone = 0;
    LESSON_ORDER.forEach(function (lesson) {
      if (state.done.indexOf(lesson.path) !== -1) {
        totalDone += 1;
        perLevel[lesson.level] += 1;
      }
    });
    return {
      totalDone: totalDone,
      total: TOTAL,
      perLevel: perLevel,
      perLevelTrack: perLevelTrack(state.done),
      levelTotals: LEVEL_TOTALS,
      trackTotals: TRACK_TOTALS,
      streakDays: state.streak.days || 0,
      streakLast: state.streak.last || null,
      nextLesson: nextLesson()
    };
  }

  /* API từ vựng cho trang flashcards (cùng khóa localStorage):
     setWord('apple', true, '/hoc/a1/...html', 'a1'). */
  function setWord(word, known, lesson, level) {
    var key = String(word || '').trim().toLowerCase();
    if (!key) { return; }
    var state = load();
    state.words[key] = {
      known: !!known,
      lesson: lesson || '',
      level: level || ''
    };
    save(state);
  }

  function getWord(word) {
    var key = String(word || '').trim().toLowerCase();
    return load().words[key] || null;
  }

  window.DEProgress = {
    isDone: isDone,
    toggleDone: toggleDone,
    getStats: getStats,
    touchStreak: touchStreak,
    nextLesson: nextLesson,
    setWord: setWord,
    getWord: getWord
  };

  /* ---- Giao diện ---- */

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderProgressBoxes() {
    var boxes = document.querySelectorAll('[data-de-progress-box]');
    if (!boxes.length) { return; }
    var stats = getStats();
    var html = '<h2>Tiến độ của bạn</h2>';
    if (stats.totalDone === 0 && stats.streakDays === 0) {
      html += '<p>Chưa có tiến độ — đánh dấu bài đã học để theo dõi.</p>';
    }
    html += '<p>Đã học xong ' + stats.totalDone + '/' + TOTAL
      + ' bài (cả hai lộ trình; chứng chỉ chỉ cần một lộ trình mỗi cấp)</p>';
    html += '<p>' + LEVELS.map(function (lv) {
      var c = stats.perLevelTrack[lv], t = TRACK_TOTALS[lv];
      return lv.toUpperCase() + ': tổng quát ' + c.general + '/' + t.general
        + ', Kingdom ' + c.kingdom + '/' + t.kingdom;
    }).join(' · ') + '</p>';
    var pct = Math.round(stats.totalDone / TOTAL * 100);
    html += '<div class="de-progress-bar" role="progressbar" aria-valuenow="'
      + stats.totalDone + '" aria-valuemin="0" aria-valuemax="' + TOTAL
      + '" aria-label="Tiến độ học"><i class="de-progress-fill" style="width:'
      + pct + '%"></i></div>';
    html += '<p>Chuỗi ngày học: ' + stats.streakDays + ' ngày</p>';
    /* Bài học 5 phút hôm nay (Phase 1): một dòng gọn — chưa học hôm nay thì
       gợi ý bài tiếp theo, học rồi thì ghi nhận. */
    var today = todayStr(0);
    if (stats.nextLesson && stats.streakLast !== today) {
      html += '<p><strong>Bài học 5 phút hôm nay:</strong> <a href="'
        + esc(stats.nextLesson.path) + '">'
        + esc(stats.nextLesson.level.toUpperCase()) + ' — '
        + esc(stats.nextLesson.title) + '</a> — học một phần, làm vài câu bài tập cũng tính chuỗi ngày.</p>';
    } else if (stats.streakLast === today) {
      html += '<p><strong>Hôm nay bạn đã học rồi</strong> — chuỗi ' + stats.streakDays + ' ngày. Mai quay lại học tiếp nhé.</p>';
    }
    try {
      var mistakes = JSON.parse(localStorage.getItem('de-mistakes-v1') || '[]');
      if (Array.isArray(mistakes) && mistakes.length) {
        html += '<p><a href="/so-tay-loi-sai.html">Sổ tay lỗi sai: ' + mistakes.length + ' câu cần ôn lại →</a></p>';
      }
    } catch (e) { /* sổ tay hỏng thì bỏ qua */ }
    if (stats.nextLesson) {
      html += '<p><a class="btn-highlight" href="' + esc(stats.nextLesson.path) + '">Học tiếp: '
        + esc(stats.nextLesson.level.toUpperCase()) + ' — '
        + esc(stats.nextLesson.title) + ' →</a></p>';
    } else if (stats.totalDone >= TOTAL) {
      html += '<p>Bạn đã học xong tất cả ' + TOTAL + ' bài!</p>';
    } else {
      html += '<p>Bạn đã học xong một lộ trình đầy đủ A1–C2 ('
        + stats.totalDone + '/' + TOTAL + ' bài cả hai lộ trình) — '
        + 'làm bài kiểm tra cuối cấp của lộ trình đó để nhận chứng chỉ, '
        + 'hoặc học thêm lộ trình còn lại ở <a href="/trinh-do/">trang trình độ</a>.</p>';
    }
    html += '<p><a href="/lo-trinh.html">Xem lộ trình học →</a></p>';
    for (var i = 0; i < boxes.length; i++) {
      boxes[i].innerHTML = html;
    }
  }

  function paintDoneButton(btn) {
    var done = isDone(btn.getAttribute('data-de-done'));
    btn.classList.toggle('is-done', done);
    btn.setAttribute('aria-pressed', done ? 'true' : 'false');
    btn.textContent = done
      ? '✓ Đã học xong — bấm để bỏ đánh dấu'
      : 'Đánh dấu đã học xong';
  }

  function wireDoneButtons() {
    var buttons = document.querySelectorAll('[data-de-done]');
    for (var i = 0; i < buttons.length; i++) {
      (function (btn) {
        paintDoneButton(btn);
        btn.addEventListener('click', function () {
          toggleDone(btn.getAttribute('data-de-done'));
          paintDoneButton(btn);
        });
      })(buttons[i]);
    }
  }

  function refreshUI() {
    renderProgressBoxes();
  }

  function init() {
    wireDoneButtons();
    renderProgressBoxes();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
