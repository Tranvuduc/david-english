/* _worker.js — David English Pages Worker (advanced mode).
   Cloudflare Direct Upload KHÔNG biên dịch thư mục functions/ (đã kiểm chứng
   2026-12-12: /api/ping trả về HTML trang chủ), nhưng hỗ trợ _worker.js.
   File này là nguồn duy nhất cho logic chứng chỉ; thư mục functions/ đã gỡ.
   Route /api/* -> logic chứng chỉ; còn lại forward sang static assets
   (env.ASSETS.fetch) để toàn site tĩnh chạy như cũ.
   KV binding: env.DE_CERTS (namespace "de-certs"). Chưa bind KV -> 503 rõ ràng.
   Email: SendGrid Free qua env.SENDGRID_API_KEY + env.SENDGRID_FROM
   (dự phòng: env.Sendgrid + env.Sendgridfrom).
   Chưa cấu hình key -> vẫn cấp mã, email_status "not_configured" (không chặn
   người học). Gửi lỗi -> vẫn trả mã + link xác minh, email_status "failed". */
const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/* Danh sách bài thật của từng cấp — PHẢI khớp assets/progress.js LESSON_ORDER.
   verify-de.py kiểm tra khớp này ở mỗi giai đoạn. */
const LEVEL_LESSONS = {
// Mọi cấp A1–C2: {anyOf: [[lộ trình 1], [lộ trình 2]]} + LEVEL_TRACKS cho
// biết mỗi bộ thuộc lộ trình nào. Chứng chỉ tính theo MỘT lộ trình đầy đủ:
// đủ bài của lộ trình đó + bài kiểm tra cuối cấp của chính lộ trình đó
// đạt 12/15 (client gửi track: "general" | "kingdom", mặc định "general").
  a1: { anyOf: [[
    "/hoc/a1/chao-hoi-gioi-thieu.html",
    "/hoc/a1/so-dem-ngay-gio.html",
    "/hoc/a1/gia-dinh-cua-toi.html",
    "/hoc/a1/mon-an-va-do-uong.html",
    "/hoc/a1/nha-cua-toi.html",
    "/hoc/a1/mao-tu-va-so-nhieu.html",
    "/hoc/a1/kha-nang-voi-can.html",
    "/hoc/a1/hanh-dong-dang-dien-ra.html",
    "/hoc/a1/thoi-quen-hang-ngay.html",
    "/hoc/a1/cong-viec-va-nghe-nghiep.html",
  ], [
    "/hoc/kingdom-a1/ka1-lesson-01-god-creates-the-world.html",
    "/hoc/kingdom-a1/ka1-lesson-02-adam-and-eve-in-the-garden.html",
    "/hoc/kingdom-a1/ka1-lesson-03-noah-and-the-big-boat.html",
    "/hoc/kingdom-a1/ka1-lesson-04-abraham-trusts-god.html",
    "/hoc/kingdom-a1/ka1-lesson-05-joseph-and-his-brothers.html",
    "/hoc/kingdom-a1/ka1-lesson-06-moses-and-the-burning-bush.html",
    "/hoc/kingdom-a1/ka1-lesson-07-god-gives-the-ten-words.html",
    "/hoc/kingdom-a1/ka1-lesson-08-ruth-stays-with-naomi.html",
    "/hoc/kingdom-a1/ka1-lesson-09-a-baby-in-bethlehem.html",
    "/hoc/kingdom-a1/ka1-lesson-10-jesus-calls-his-friends.html",
  ]] },
  a2: { anyOf: [[
    "/hoc/a2/everyday-english.html",
    "/hoc/a2/mua-sam-hoi-gia.html",
    "/hoc/a2/du-lich-va-ky-nghi.html",
    "/hoc/a2/suc-khoe-va-co-the.html",
    "/hoc/a2/thoi-tiet-va-mua.html",
    "/hoc/a2/ke-chuyen-qua-khu.html",
    "/hoc/a2/so-sanh-hon-va-nhat.html",
    "/hoc/a2/ke-hoach-tuong-lai.html",
    "/hoc/a2/trai-nghiem-da-tung.html",
    "/hoc/a2/luat-le-va-loi-khuyen.html",
  ], [
    "/hoc/kingdom-a2/ka2-lesson-01-daniel-in-babylon.html",
    "/hoc/kingdom-a2/ka2-lesson-02-esther-saves-her-people.html",
    "/hoc/kingdom-a2/ka2-lesson-03-jonah-runs-away.html",
    "/hoc/kingdom-a2/ka2-lesson-04-jesus-heals-a-blind-man.html",
    "/hoc/kingdom-a2/ka2-lesson-05-the-good-samaritan.html",
    "/hoc/kingdom-a2/ka2-lesson-06-jesus-feeds-five-thousand.html",
    "/hoc/kingdom-a2/ka2-lesson-07-zacchaeus-changes.html",
    "/hoc/kingdom-a2/ka2-lesson-08-jesus-walks-on-water.html",
    "/hoc/kingdom-a2/ka2-lesson-09-the-empty-tomb.html",
    "/hoc/kingdom-a2/ka2-lesson-10-the-church-begins.html",
  ]] },
  b1: { anyOf: [[
    "/hoc/b1/b1-lesson-01-sermon-on-the-mount.html",
    "/hoc/b1/b1-lesson-02-life-of-david.html",
    "/hoc/b1/b1-lesson-03-prophets-isaiah.html",
    "/hoc/b1/b1-lesson-04-wisdom-proverbs-psalms.html",
    "/hoc/b1/b1-lesson-05-romans-justification.html",
    "/hoc/b1/b1-lesson-06-parables-kingdom.html",
    "/hoc/b1/b1-lesson-07-holy-spirit-acts.html",
    "/hoc/b1/b1-lesson-08-prayer-worship.html",
    "/hoc/b1/b1-lesson-09-church-one-body.html",
    "/hoc/b1/b1-lesson-10-money-work-contentment.html",
    "/hoc/b1/b1-lesson-11-mission-nations.html",
    "/hoc/b1/b1-lesson-12-revelation-hope.html",
  ], [
    "/hoc/b1-tong-quat/cong-viec-va-doi-song.html",
    "/hoc/b1-tong-quat/du-lich-tu-tuc.html",
    "/hoc/b1-tong-quat/suc-khoe-va-thoi-quen.html",
    "/hoc/b1-tong-quat/tien-bac-hang-ngay.html",
    "/hoc/b1-tong-quat/cong-nghe-va-mang-xa-hoi.html",
    "/hoc/b1-tong-quat/ke-chuyen-hap-dan.html",
    "/hoc/b1-tong-quat/moi-truong-song.html",
    "/hoc/b1-tong-quat/on-tap-thuyet-trinh-b1.html",
  ]] },
  b2: { anyOf: [[
    "/hoc/b2/b2-lesson-01-living-as-exiles.html",
    "/hoc/b2/b2-lesson-02-suffering-and-hope.html",
    "/hoc/b2/b2-lesson-03-wisdom-for-decisions.html",
    "/hoc/b2/b2-lesson-04-the-christian-mind.html",
    "/hoc/b2/b2-lesson-05-leadership-and-serving.html",
    "/hoc/b2/b2-lesson-06-evangelism-in-a-pluralist-world.html",
  ], [
    "/hoc/b2-tong-quat/su-nghiep-va-thang-tien.html",
    "/hoc/b2-tong-quat/tranh-luan-va-y-kien.html",
    "/hoc/b2-tong-quat/khoa-hoc-va-doi-song.html",
    "/hoc/b2-tong-quat/truyen-thong-va-tin-tuc.html",
    "/hoc/b2-tong-quat/quan-he-va-xa-hoi.html",
    "/hoc/b2-tong-quat/uoc-mo-va-dieu-kien.html",
    "/hoc/b2-tong-quat/kinh-doanh-va-khoi-nghiep.html",
    "/hoc/b2-tong-quat/on-tap-thuyet-trinh-b2.html",
  ]] },
  c1: { anyOf: [[
    "/hoc/c1/dam-phan-trong-cong-viec.html",
    "/hoc/c1/dan-dat-cuoc-hop.html",
    "/hoc/c1/doc-so-lieu-va-xu-huong.html",
    "/hoc/c1/thuyet-phuc-va-tranh-luan.html",
    "/hoc/c1/thay-doi-trong-cong-ty.html",
    "/hoc/c1/van-hoa-va-truyen-thong.html",
    "/hoc/c1/tien-bac-va-tuong-lai.html",
    "/hoc/c1/on-tap-thuyet-trinh-cuoi-cap.html",
  ], [
    "/hoc/kingdom-c1/kc1-lesson-01-the-gospel-of-the-kingdom.html",
    "/hoc/kingdom-c1/kc1-lesson-02-covenant-and-promise.html",
    "/hoc/kingdom-c1/kc1-lesson-03-the-cross-and-resurrection.html",
    "/hoc/kingdom-c1/kc1-lesson-04-the-holy-spirit-and-sanctification.html",
    "/hoc/kingdom-c1/kc1-lesson-05-reading-the-psalms-well.html",
    "/hoc/kingdom-c1/kc1-lesson-06-faith-and-works.html",
    "/hoc/kingdom-c1/kc1-lesson-07-the-church-and-culture.html",
    "/hoc/kingdom-c1/kc1-lesson-08-hope-and-new-creation.html",
  ]] },
  c2: { anyOf: [[
    "/hoc/c2/viet-hoc-thuat-chinh-xac.html",
    "/hoc/c2/tranh-luan-tinh-te.html",
    "/hoc/c2/hai-huoc-cham-biem-va-ham-y.html",
    "/hoc/c2/nghien-cuu-va-bang-chung.html",
    "/hoc/c2/dam-phan-cap-cao.html",
    "/hoc/c2/dien-thuyet-truoc-dam-dong.html",
    "/hoc/c2/van-ban-phuc-tap.html",
    "/hoc/c2/on-tap-bai-noi-cuoi-cap.html",
  ], [
    "/hoc/kingdom-c2/kc2-lesson-01-translating-the-bible-precisely.html",
    "/hoc/kingdom-c2/kc2-lesson-02-apologetics-with-gentleness.html",
    "/hoc/kingdom-c2/kc2-lesson-03-preaching-expository-sermons.html",
    "/hoc/kingdom-c2/kc2-lesson-04-theology-of-suffering-revisited.html",
    "/hoc/kingdom-c2/kc2-lesson-05-ethics-in-a-plural-age.html",
    "/hoc/kingdom-c2/kc2-lesson-06-poetry-and-prophecy.html",
    "/hoc/kingdom-c2/kc2-lesson-07-church-history-in-english.html",
    "/hoc/kingdom-c2/kc2-lesson-08-capstone-teaching-the-faith.html",
  ]] }
};
const LEVEL_TRACKS = {
  a1: ["general", "kingdom"],
  a2: ["general", "kingdom"],
  b1: ["kingdom", "general"],
  b2: ["kingdom", "general"],
  c1: ["general", "kingdom"],
  c2: ["general", "kingdom"],
};
const LEVEL_NAMES = {
  a1: "A1 — Khởi đầu",
  a2: "A2 — Sơ cấp",
  b1: "B1 — Trung cấp",
  b2: "B2 — Trung cao cấp",
  c1: "C1 — Nâng cao",
  c2: "C2 — Thành thạo",
};
const PASS_SCORE = 12;
const PASS_TOTAL = 15;

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function randomCode(level) {
  const year = new Date().getFullYear();
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (const b of bytes) suffix += CROCKFORD[b % 32];
  return `DE-${level.toUpperCase()}-${year}-${suffix}`;
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function isEmail(s) {
  return typeof s === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
}

/* GET /api/ping -> {ok:true, functions:"live", time}.
   Probe kiểm chứng worker có chạy không. */
function handlePing() {
  return new Response(
    JSON.stringify({ ok: true, functions: "live", time: new Date().toISOString() }),
    { headers: { "Content-Type": "application/json; charset=utf-8" } },
  );
}

/* POST /api/certificate {name, email, level, track, lessonsDone:[...paths], quiz:{score,total,date}}
   -> {ok, code, verifyUrl, email_status} | {ok:false, error, message}
   Ràng buộc (plan §5.2): đủ 8 bài của cấp trong de-progress-v1 + final quiz
   >= 80% (de-quiz-v1). Mã: DE-<LEVEL>-<NĂM>-<6 ký tự Crockford base32>.
   Một email chỉ 1 mã mỗi cấp; xin lại trả về mã cũ.
   Rate-limit: tối đa 3 lần cấp/ngày cho mỗi email. */
async function handleCertificatePost(request, env) {
  const kv = env.DE_CERTS;
  if (!kv) {
    return json(503, {
      ok: false,
      error: "kv_not_configured",
      message: "Hệ thống cấp chứng chỉ chưa bật (KV chưa cấu hình). Hãy thử lại sau.",
    });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { ok: false, error: "bad_json", message: "Dữ liệu gửi lên không đúng định dạng." });
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const level = typeof body.level === "string" ? body.level.trim().toLowerCase() : "";
  if (!name || name.length > 100) {
    return json(400, { ok: false, error: "bad_name", message: "Hãy nhập tên hiển thị trên chứng chỉ (tối đa 100 ký tự)." });
  }
  if (!isEmail(email)) {
    return json(400, { ok: false, error: "bad_email", message: "Email chưa đúng định dạng." });
  }
  if (!LEVEL_LESSONS[level]) {
    return json(400, { ok: false, error: "bad_level", message: "Trình độ chưa có chương trình chứng chỉ." });
  }
  // Lộ trình: "general" (mặc định) hoặc "kingdom". Bài học + bài kiểm tra
  // cuối cấp phải thuộc cùng một lộ trình.
  const track = body.track === undefined ? "general" : body.track;
  if (track !== "general" && track !== "kingdom") {
    return json(400, { ok: false, error: "bad_track", message: "Lộ trình chưa đúng (general hoặc kingdom)." });
  }
  // Kiểm tra điều kiện hoàn thành (chống gian lận tối thiểu, plan §5.2):
  const lessonsDone = Array.isArray(body.lessonsDone) ? body.lessonsDone : [];
  const spec = LEVEL_LESSONS[level];
  const sets = spec.anyOf;
  const set = sets[LEVEL_TRACKS[level].indexOf(track)];
  const missing = set.filter((p) => !lessonsDone.includes(p));
  if (missing.length > 0) {
    const trackName = track === "kingdom"
      ? `Kingdom English ${level.toUpperCase()}`
      : `${level.toUpperCase()} tổng quát`;
    const other = sets[1 - LEVEL_TRACKS[level].indexOf(track)];
    const message = `Bạn chưa học xong đủ lộ trình ${trackName}: cần đủ ${set.length} bài của lộ trình này (còn thiếu ${missing.length} bài) + bài kiểm tra cuối cấp của chính lộ trình đó đạt ${PASS_SCORE}/${PASS_TOTAL}. Lộ trình còn lại cần đủ ${other.length} bài + bài kiểm tra cuối cấp của lộ trình đó — hai lộ trình không cộng dồn với nhau.`;
    return json(403, { ok: false, error: "lessons_incomplete", message, missing });
  }
  const quiz = body.quiz && typeof body.quiz === "object" ? body.quiz : {};
  const score = Number(quiz.score);
  const total = Number(quiz.total);
  if (!Number.isFinite(score) || total !== PASS_TOTAL || score < PASS_SCORE || score > total) {
    return json(403, {
      ok: false,
      error: "quiz_not_passed",
      message: `Bài kiểm tra cuối cấp ${track === "kingdom" ? "Kingdom English " : ""}${level.toUpperCase()} cần đạt ít nhất ${PASS_SCORE}/${PASS_TOTAL} (80%).`,
    });
  }
  // Rate-limit: tối đa 3 lần cấp/ngày cho mỗi email (kể cả xin lại).
  const today = new Date().toISOString().slice(0, 10);
  const emailHash = await sha256Hex(email);
  const rateKey = `rate:${emailHash}:${today}`;
  const rateRaw = await kv.get(rateKey);
  const rateCount = rateRaw ? parseInt(rateRaw, 10) || 0 : 0;
  if (rateCount >= 3) {
    return json(429, {
      ok: false,
      error: "rate_limited",
      message: "Bạn đã xin chứng chỉ 3 lần hôm nay. Hãy thử lại vào ngày mai.",
    });
  }
  // Một email chỉ 1 mã mỗi cấp; xin lại trả về mã cũ.
  const indexKey = `email:${level}:${emailHash}`;
  const existingCode = await kv.get(indexKey);
  if (existingCode) {
    const rec = await kv.get(`cert:${existingCode}`, "json");
    await kv.put(rateKey, String(rateCount + 1), { expirationTtl: 86400 });
    return json(200, {
      ok: true,
      code: existingCode,
      verifyUrl: `/chung-chi/?id=${existingCode}`,
      email_status: "already_issued",
      issuedDate: rec ? rec.date : null,
    });
  }
  // Tạo mã duy nhất (thử lại nếu trùng — cực hiếm).
  let code = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = randomCode(level);
    if (!(await kv.get(`cert:${candidate}`))) {
      code = candidate;
      break;
    }
  }
  if (!code) {
    return json(500, { ok: false, error: "code_failed", message: "Không tạo được mã chứng chỉ. Hãy thử lại." });
  }
  const record = {
    code,
    name,
    level,
    levelName: LEVEL_NAMES[level],
    score,
    total,
    track,
    date: today,
    emailHash,
  };
  await kv.put(`cert:${code}`, JSON.stringify(record));
  await kv.put(indexKey, code);
  await kv.put(rateKey, String(rateCount + 1), { expirationTtl: 86400 });
  // Gửi email (nếu đã cấu hình SendGrid; chưa thì không chặn).
  let emailStatus = "not_configured";
  // Tên chuẩn SENDGRID_API_KEY/SENDGRID_FROM; nhận thêm tên dự phòng
  // Sendgrid/Sendgridfrom (tên David đã đặt trong Cloudflare 2026-12-12).
  const apiKey = env.SENDGRID_API_KEY || env.Sendgrid;
  const from = env.SENDGRID_FROM || env.Sendgridfrom;
  if (apiKey && from) {
    try {
      const verifyUrl = `https://davidlearning.com/chung-chi/?id=${code}`;
      const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email }] }],
          from: { email: from, name: "David English" },
          subject: `Chứng chỉ hoàn thành khóa học ${level.toUpperCase()} — David English`,
          content: [
            {
              type: "text/plain",
              value:
                `Chúc mừng ${name}!\n\n` +
                `Bạn đã hoàn thành trình độ ${LEVEL_NAMES[level]} trên David English ` +
                `(bài kiểm tra cuối cấp ${score}/${total}).\n\n` +
                `Mã chứng chỉ: ${code}\n` +
                `Xem và in chứng chỉ tại: ${verifyUrl}\n\n` +
                `Chứng chỉ hoàn thành khóa học trên David English — không phải chứng chỉ ` +
                `chính thức của Cambridge, ETS hay Pearson.`,
            },
          ],
        }),
      });
      emailStatus = res.ok ? "sent" : "failed";
    } catch {
      emailStatus = "failed";
    }
  }
  return json(200, {
    ok: true,
    code,
    verifyUrl: `/chung-chi/?id=${code}`,
    email_status: emailStatus,
    issuedDate: today,
  });
}

/* GET /api/verify?id=DE-C1-2026-XXXXXX
   -> {ok, name, level, levelName, score, total, date, code}
   hoặc 404 {ok:false, error:"not_found"}. KHÔNG trả email (riêng tư). */
async function handleVerifyGet(request, env) {
  const kv = env.DE_CERTS;
  if (!kv) {
    return json(503, {
      ok: false,
      error: "kv_not_configured",
      message: "Hệ thống xác minh chưa bật (KV chưa cấu hình). Hãy thử lại sau.",
    });
  }
  const url = new URL(request.url);
  const id = (url.searchParams.get("id") || "").trim().toUpperCase();
  if (!/^DE-[A-Z][0-9]-\d{4}-[0-9A-HJKMNP-TV-Z]{6}$/.test(id)) {
    return json(400, { ok: false, error: "bad_id", message: "Mã chứng chỉ chưa đúng định dạng." });
  }
  const rec = await kv.get(`cert:${id}`, "json");
  if (!rec) {
    return json(404, { ok: false, error: "not_found", message: "Không tìm thấy chứng chỉ với mã này." });
  }
  return json(200, {
    ok: true,
    code: rec.code,
    name: rec.name,
    level: rec.level,
    levelName: rec.levelName,
    score: rec.score,
    total: rec.total,
    track: rec.track || null,
    date: rec.date,
  });
}


/* ==========================================================================
   AI tools — port từ api/chat.js + api/grade-writing.js + api/quiz-generate.js
   (Vercel functions, 404 trên Cloudflare) sang _worker.js 2026-12-12.
   Hợp đồng request/response giữ nguyên như bản Vercel.
   $0 cứng: chỉ free tier Groq (chính) + Gemini (dự phòng); hết quota -> 429.
   Key đọc từ env.GROQ_API_KEY / env.GEMINI_API_KEY (Pages secrets).
   Chưa có key -> 503 {error:"not_configured"} + thông báo thân thiện
   (riêng grade-writing trả điểm dự phòng heuristic như bản gốc).
   Rate limit theo IP trong bộ nhớ isolate — xấp xỉ như bản Vercel;
   lớp bảo vệ $0 thật là quota free tier của nhà cung cấp.
   Không log câu hỏi/bài viết/chủ đề của người dùng. */

const AI_GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent";
const AI_GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const AI_GROQ_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];

/*SITE-SECTIONS-BEGIN — sinh tự động bởi _build.py từ site-manifest, đừng sửa tay*/
const AI_SITE_SECTIONS = [
  {
    "name": "Trang chủ",
    "url": "/",
    "status": "available"
  },
  {
    "name": "Bài xếp lớp",
    "url": "/bai-xep-lop.html",
    "status": "available",
    "note": "giới thiệu và dẫn vào bài kiểm tra trình độ thật"
  },
  {
    "name": "English Level Check — kiểm tra trình độ",
    "url": "/tro-choi/english-level-check.html",
    "status": "available"
  },
  {
    "name": "Trình độ A1",
    "url": "/trinh-do/a1.html",
    "status": "available",
    "lessons": 20,
    "note": "hai lộ trình: 10 bài A1 tổng quát + 10 bài Kingdom English (học qua Kinh Thánh), mỗi lộ trình có bài kiểm tra cuối cấp riêng"
  },
  {
    "name": "Trình độ A2",
    "url": "/trinh-do/a2.html",
    "status": "available",
    "lessons": 20,
    "note": "hai lộ trình: 10 bài A2 tổng quát + 10 bài Kingdom English (học qua Kinh Thánh), mỗi lộ trình có bài kiểm tra cuối cấp riêng"
  },
  {
    "name": "Trình độ B1",
    "url": "/trinh-do/b1.html",
    "status": "available",
    "lessons": 20,
    "note": "hai lộ trình: 8 bài B1 tổng quát + 12 bài Kingdom English (học qua Kinh Thánh)"
  },
  {
    "name": "Trình độ B2",
    "url": "/trinh-do/b2.html",
    "status": "available",
    "lessons": 14,
    "note": "hai lộ trình: 8 bài B2 tổng quát + 6 bài Kingdom English (học qua Kinh Thánh)"
  },
  {
    "name": "Trình độ C1",
    "url": "/trinh-do/c1.html",
    "status": "available",
    "lessons": 16,
    "note": "hai lộ trình: 8 bài C1 tổng quát + 8 bài Kingdom English (học qua Kinh Thánh), mỗi lộ trình có bài kiểm tra cuối cấp riêng"
  },
  {
    "name": "Trình độ C2",
    "url": "/trinh-do/c2.html",
    "status": "available",
    "lessons": 16,
    "note": "hai lộ trình: 8 bài C2 tổng quát + 8 bài Kingdom English (học qua Kinh Thánh), mỗi lộ trình có bài kiểm tra cuối cấp riêng"
  },
  {
    "name": "Lộ trình học (bắt đầu ở đây)",
    "url": "/lo-trinh.html",
    "status": "available",
    "note": "trang bắt đầu duy nhất: kiểm tra trình độ, bắt đầu đúng cấp, thứ tự học A1-C2 và theo dõi tiến độ"
  },
  {
    "name": "Học với David (học 1 kèm 1)",
    "url": "/hoc-voi-david.html",
    "status": "available",
    "note": "lớp học 1 kèm 1 với David; học phí và lịch học trao đổi sau khi đánh giá trình độ"
  },
  {
    "name": "Theo kỹ năng (Nghe, Nói, Đọc, Viết)",
    "url": "/ky-nang/",
    "status": "available"
  },
  {
    "name": "Luyện nói shadowing",
    "url": "/ky-nang/luyen-noi.html",
    "status": "available",
    "note": "12 bài shadowing A2-C1: nghe giọng mẫu, ghi âm giọng của bạn ngay trên trình duyệt, nghe so sánh A/B; bản ghi không tải lên máy chủ, không chấm điểm AI"
  },
  {
    "name": "Luyện thi (IELTS, TOEIC, PTE, TOEFL, VSTEP)",
    "url": "/luyen-thi/",
    "status": "available"
  },
  {
    "name": "Đề luyện tập TOEIC/IELTS/PTE",
    "url": "/luyen-thi/",
    "status": "available",
    "note": "24 đề luyện tập tự biên soạn, 8 đề mỗi kỳ thi (TOEIC 20 câu/đề mục tiêu khoảng 450-750, IELTS Reading 15 câu/đề band 5.5-7.0, PTE 15 câu/đề mục tiêu khoảng 50-70) tại /luyen-thi/toeic/de-01.html tới de-08.html và tương tự cho ielts/pte; chấm điểm thô + giải thích trên trang, không phải đề thi thật, không quy đổi ra điểm thi chính thức"
  },
  {
    "name": "Trẻ em",
    "url": "/tre-em.html",
    "status": "available"
  },
  {
    "name": "Tiếng Anh công việc",
    "url": "/cong-viec.html",
    "status": "available"
  },
  {
    "name": "Du học",
    "url": "/du-hoc.html",
    "status": "available"
  },
  {
    "name": "Sách học & tài nguyên miễn phí",
    "url": "/sach/",
    "status": "available"
  },
  {
    "name": "Sổ tay lỗi sai",
    "url": "/so-tay-loi-sai.html",
    "status": "available",
    "note": "câu trả lời sai trong bài tập được lưu trên trình duyệt để ôn lại"
  },
  {
    "name": "Sách học",
    "url": "/sach/",
    "status": "available"
  },
  {
    "name": "Trò chơi & Công cụ",
    "url": "/tro-choi/",
    "status": "available",
    "tools": 21
  },
  {
    "name": "Trò chuyện AI",
    "url": "/tro-chuyen-ai.html",
    "status": "available"
  },
  {
    "name": "Tra từ bằng AI",
    "url": "/cong-cu/tu-vung.html",
    "status": "available"
  },
  {
    "name": "Chữa bài viết bằng AI",
    "url": "/cong-cu/viet.html",
    "status": "available"
  }
];
/*SITE-SECTIONS-END*/

function aiReady(env) {
  return Boolean(env.GROQ_API_KEY || env.GEMINI_API_KEY);
}

const _aiHits = new Map();
const _aiSalt = Math.random().toString(36).slice(2);
function aiRateOk(request, bucket, perHour, perDay) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  let h = 2166136261;
  const s = _aiSalt + "|" + bucket + "|" + ip;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  const key = (h >>> 0).toString(16);
  const now = Date.now();
  let arr = (_aiHits.get(key) || []).filter((t) => now - t < 24 * 3600 * 1000);
  const lastHour = arr.filter((t) => now - t < 3600 * 1000).length;
  if (lastHour >= perHour || arr.length >= perDay) { _aiHits.set(key, arr); return false; }
  arr.push(now);
  _aiHits.set(key, arr);
  if (_aiHits.size > 5000) _aiHits.delete(_aiHits.keys().next().value);
  return true;
}

async function aiFetch(url, opts, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

/* Gọi LLM: Groq trước, Gemini dự phòng. turns = [{role:"user"|"assistant",text}]
   Trả {status:"ok",text,source} | {status:"quota"} | {status:"error",timeout?} */
async function askAI(env, system, turns, o) {
  const providers = [];
  if (env.GROQ_API_KEY) providers.push("groq");
  if (env.GEMINI_API_KEY) providers.push("gemini");
  let sawQuota = false;
  for (const name of providers) {
    try {
      let r, text = "";
      if (name === "groq") {
        const messages = [{ role: "system", content: system },
          ...turns.map((t) => ({ role: t.role, content: t.text }))];
        let lastStatus = 0;
        for (const model of AI_GROQ_MODELS) {
          r = await aiFetch(AI_GROQ_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.GROQ_API_KEY}` },
            body: JSON.stringify({ model, messages, temperature: o.temperature, max_tokens: o.maxTokens }),
          }, o.groqTimeout);
          if (r.status === 429) { sawQuota = true; lastStatus = 429; break; }
          if (!r.ok) { lastStatus = r.status; continue; }
          const data = await r.json();
          text = String(data?.choices?.[0]?.message?.content || "").trim();
          if (text) break;
        }
        if (text) return { status: "ok", text, source: "groq" };
        if (lastStatus === 429) continue;
        continue;
      } else {
        const contents = turns.map((t) => ({
          role: t.role === "assistant" ? "model" : "user",
          parts: [{ text: t.text }],
        }));
        r = await aiFetch(AI_GEMINI_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: system }] },
            contents,
            generationConfig: { temperature: o.temperature, maxOutputTokens: o.maxTokens },
          }),
        }, o.geminiTimeout);
        if (r.status === 429) { sawQuota = true; continue; }
        if (!r.ok) continue;
        const data = await r.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        text = parts.map((p) => p.text || "").join("").trim();
        if (text) return { status: "ok", text, source: "gemini" };
      }
    } catch (e) {
      if (e && e.name === "AbortError") return { status: "error", timeout: true };
      /* lỗi mạng: thử nhà tiếp theo */
    }
  }
  return sawQuota ? { status: "quota" } : { status: "error" };
}

async function aiReadBody(request) {
  const s = await request.text();
  if (s.length > 20000) throw new Error("big");
  return s ? JSON.parse(s) : {};
}

/* ---------------- /api/chat ---------------- */
const CHAT_SYSTEM = [
  "Bạn là trợ lý AI của David English — trang học tiếng Anh miễn phí cho người Việt.",
  "Trả lời bằng tiếng Việt, ngắn gọn (tối đa khoảng 250 từ), giọng ấm áp, rõ ràng, dễ hiểu cho người đang học tiếng Anh.",
  "Giải thích ngữ pháp và từ vựng bằng tiếng Việt, kèm ví dụ tiếng Anh ngắn và dịch nghĩa. Khi giải thích phát âm, dùng phiên âm đơn giản mà người Việt đọc được.",
  "Khi người dùng hỏi về bài học, đề thi thử hay tài liệu trên trang: chỉ dẫn tới các mục trong TÀI LIỆU TRÊN TRANG (đường dẫn bắt đầu bằng \"/\"). Nếu nội dung họ hỏi chưa có trên trang, nói thẳng là chưa có rồi gợi ý mục phù hợp nhất; tuyệt đối không bịa ra bài học hay link không có thật.",
  "Câu trả lời phải là VĂN BẢN THUẦN (plain text) — tuyệt đối không dùng bất kỳ định dạng Markdown nào: không **in đậm**, không __in đậm__, không tiêu đề # hay ##, không tiêu đề đánh số kiểu Markdown; chỉ dùng dòng trống để tách đoạn, và chỉ dùng dạng \"1. \" để đánh số khi thật sự cần liệt kê.",
  "Không bao giờ nói câu trả lời đã được giáo viên duyệt — mọi câu trả lời đều là AI soạn, chưa duyệt.",
  "Không trả lời về chính trị hay các chủ đề ngoài việc học tiếng Anh.",
].join(" ");
const CHAT_MODES = {
  vocab: "Người dùng muốn tra một từ/cụm từ tiếng Anh. Trả lời theo đúng dạng: (1) Nghĩa tiếng Việt chính, (2) Phiên âm đơn giản, (3) 2 ví dụ ngắn kèm dịch, (4) 1 từ đồng nghĩa. Nếu từ có nhiều nghĩa, cho nghĩa thường gặp nhất trước. Không bịa nghĩa. Trả lời bằng văn bản thuần, không dùng **, __, #, ## hay bất kỳ định dạng Markdown nào.",
  writing: "Người dùng gửi một đoạn văn tiếng Anh nhờ chữa. Liệt kê từng lỗi ngữ pháp/từ vựng (trích đúng chỗ sai), sửa từng lỗi, giải thích ngắn bằng tiếng Việt, rồi đưa một bản viết lại hay hơn. Khích lệ người học. Không chấm điểm số. Trả lời bằng văn bản thuần, không dùng **, __, #, ## hay bất kỳ định dạng Markdown nào.",
};
function aiSiteContext() {
  const lines = ["TÀI LIỆU TRÊN TRANG David English — chỉ dùng những mục dưới đây, tuyệt đối không bịa link hay đoán slug:"];
  for (const s of AI_SITE_SECTIONS) {
    let line = `- ${s.name}: ${s.url} (trạng thái: ${s.status || "available"}`;
    if (s.lessons) line += `, ${s.lessons} bài học`;
    if (s.tools) line += `, ${s.tools} công cụ`;
    if (s.note) line += ` — ${s.note}`;
    lines.push(line + ")");
  }
  lines.push("Lưu ý: mục ghi \"demo\" chỉ là bản demo, không phải bài kiểm tra thật — hướng người dùng tới English Level Check (/tro-choi/english-level-check.html) khi họ muốn kiểm tra trình độ thật. Mục ghi \"hướng dẫn học\" có nội dung hướng dẫn, chưa có bài học theo bài.");
  return lines.join("\n");
}
function aiStripMarkdown(text) {
  let s = String(text || "");
  s = s.replace(/\*\*([^*]+)\*\*/g, "$1");
  s = s.replace(/__([^_]+)__/g, "$1");
  s = s.replace(/^#{1,6}\s+/gm, "");
  s = s.replace(/\*\*/g, "").replace(/__/g, "");
  return s;
}
async function handleChat(request, env) {
  if (request.method === "GET") return json(200, { ok: 1, ready: aiReady(env) });
  if (request.method !== "POST") return json(405, { ok: false, error: "method_not_allowed" });
  let b;
  try { b = await aiReadBody(request); } catch { return json(400, { error: "bad", message: "Dữ liệu gửi lên không đúng định dạng." }); }
  const question = String(b.question || "").trim();
  if (!question || question.length > 500) {
    return json(400, { error: "bad", message: "Câu hỏi phải từ 1 đến 500 ký tự." });
  }
  const history = Array.isArray(b.history) ? b.history.slice(-2) : [];
  const mode = typeof b.mode === "string" ? b.mode : "chat";
  if (!aiRateOk(request, "chat", 10, 50)) {
    return json(429, { error: "rate_limited", message: "Bạn hỏi hơi nhanh, mời thử lại sau ít phút nhé." });
  }
  if (!aiReady(env)) {
    return json(503, { error: "not_configured", message: "Tính năng AI chưa bật — đang được chuẩn bị, mời bạn quay lại sau." });
  }
  const turns = [];
  for (const h of history) {
    if (typeof h.q === "string" && h.q.trim()) turns.push({ role: "user", text: h.q.slice(0, 500) });
    if (typeof h.a === "string" && h.a.trim()) turns.push({ role: "assistant", text: h.a.slice(0, 1500) });
  }
  turns.push({ role: "user", text: question });
  const system = CHAT_SYSTEM + "\n\n" + aiSiteContext() + (CHAT_MODES[mode] ? "\n\n" + CHAT_MODES[mode] : "");
  const ai = await askAI(env, system, turns, { temperature: 0.3, maxTokens: 1000, groqTimeout: 8000, geminiTimeout: 25000 });
  if (ai.status === "quota") return json(429, { error: "quota", message: "Hôm nay đã hết lượt trả lời miễn phí, mời bạn quay lại sau 0:00 giờ." });
  if (ai.status !== "ok") return json(500, { error: "error", message: "Có lỗi xảy ra, mời thử lại sau." });
  return json(200, { answer: aiStripMarkdown(ai.text), source: ai.source });
}

/* ---------------- /api/grade-writing ---------------- */
const GRADE_SYSTEM = [
  "Bạn là giám khảo chấm bài viết tiếng Anh cho người Việt học tiếng Anh.",
  "Chấm bài viết dưới đây theo đúng 4 tiêu chí, thang 3.0–9.0, bước 0.5:",
  "(1) task: hoàn thành yêu cầu đề bài (lạc đề hoặc chép lại đề: 4.0 trở xuống).",
  "(2) coherence: mạch lạc, liên kết giữa các ý và đoạn.",
  "(3) lexical: vốn từ, dùng từ đúng và đa dạng.",
  "(4) grammar: phạm vi và độ chính xác ngữ pháp.",
  "Trả lời DUY NHẤT bằng JSON hợp lệ, không thêm chữ nào ngoài JSON, đúng dạng sau:",
  "{\"task\": 6.0, \"coherence\": 6.5, \"lexical\": 6.0, \"grammar\": 6.5,",
  "\"strengths\": \"điểm mạnh, viết bằng tiếng Việt, 1-2 câu\",",
  "\"improvements\": \"cần cải thiện, viết bằng tiếng Việt, 1-2 câu\",",
  "\"examples\": [\"một câu sai trong bài -> cách sửa đúng\"]}",
  "strengths/improvements viết bằng tiếng Việt, ngắn gọn, cụ thể cho bài này.",
].join(" ");
function heuristicBand(text) {
  const w = (text.toLowerCase().match(/[a-z']+/g) || []);
  const n = w.length;
  if (n < 20) return null;
  const u = {};
  w.forEach((x) => { u[x] = 1; });
  const ttr = Object.keys(u).length / n;
  const avg = w.join("").length / n;
  const sents = (text.match(/[.!?]+/g) || []).length || 1;
  const c1 = Math.min(((text.match(/\b(however|although|whereas|moreover|furthermore|therefore|nevertheless|for example|for instance|as a result|while|despite)\b/gi) || []).length / 4), 1);
  const c2 = Math.min(((text.match(/\b(which|who|whereas|although|because|while|if|unless|since|even though)\b/gi) || []).length / 4), 1);
  const s = Math.min(n / 120, 1) * 0.3
    + Math.min(Math.max((ttr - 0.45) / 0.25, 0), 1) * 0.2
    + Math.min(Math.max((avg - 3.9) / 1.2, 0), 1) * 0.15
    + c1 * 0.15 + c2 * 0.1
    + Math.min(Math.max((n / sents - 9) / 10, 0), 1) * 0.1;
  return 4 + s * 3;
}
function gradeFallback(essay) {
  const band = heuristicBand(essay);
  const overall = band == null ? 4 : Math.max(3, Math.min(9, Math.round(Math.min(7, band) * 2) / 2));
  return {
    graded_by: "fallback", ai_reviewed: false, label: "AI, chưa duyệt",
    task: null, coherence: null, lexical: null, grammar: null,
    overall, strengths: "", improvements: "", examples: [],
  };
}
function clampHalf(x) {
  const n = parseFloat(x);
  if (!isFinite(n)) return null;
  return Math.max(3, Math.min(9, Math.round(n * 2) / 2));
}
function parseGrade(text) {
  if (!text) return null;
  let s = String(text).trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) s = fenced[1].trim();
  const start = s.indexOf("{"), end = s.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let obj;
  try { obj = JSON.parse(s.slice(start, end + 1)); } catch { return null; }
  const out = {};
  for (const k of ["task", "coherence", "lexical", "grammar"]) {
    out[k] = clampHalf(obj[k]);
    if (out[k] == null) return null;
  }
  out.overall = Math.max(3, Math.min(9, Math.round(((out.task + out.coherence + out.lexical + out.grammar) / 4) * 2) / 2));
  out.strengths = typeof obj.strengths === "string" ? obj.strengths.slice(0, 500) : "";
  out.improvements = typeof obj.improvements === "string" ? obj.improvements.slice(0, 500) : "";
  out.examples = Array.isArray(obj.examples)
    ? obj.examples.filter((x) => typeof x === "string").slice(0, 3).map((x) => x.slice(0, 300)) : [];
  out.graded_by = "ai"; out.ai_reviewed = false; out.label = "AI, chưa duyệt";
  return out;
}
async function handleGradeWriting(request, env) {
  if (request.method === "GET") return json(200, { ok: 1, ready: aiReady(env), max_chars: 3000 });
  if (request.method !== "POST") return json(405, { ok: false, error: "method_not_allowed" });
  let b;
  try { b = await aiReadBody(request); } catch { return json(400, { error: "bad", message: "Dữ liệu gửi lên không đúng định dạng." }); }
  const essay = String(b.essay || "").trim();
  const prompt = String(b.prompt || "").slice(0, 200);
  const context = String(b.context || "").slice(0, 200);
  if (!essay || essay.length < 20 || essay.length > 3000) {
    return json(400, { error: "bad", message: "Bài viết phải từ 20 đến 3000 ký tự." });
  }
  if (!aiRateOk(request, "grade", 10, 50)) {
    return json(429, { error: "rate_limited", message: "Bạn gửi bài hơi nhanh, mời thử lại sau ít phút nhé." });
  }
  if (!aiReady(env)) return json(200, gradeFallback(essay));
  const userText = `Đề bài: ${prompt || context || "(không có đề cụ thể)"}\n\nBài viết cần chấm:\n${essay}`;
  const ai = await askAI(env, GRADE_SYSTEM, [{ role: "user", text: userText }],
    { temperature: 0.3, maxTokens: 1000, groqTimeout: 8000, geminiTimeout: 25000 });
  if (ai.status === "quota") return json(429, { error: "quota", message: "Hôm nay đã hết lượt chấm bài miễn phí, mời bạn quay lại sau 0:00 giờ." });
  const grade = ai.status === "ok" ? parseGrade(ai.text) : null;
  if (!grade) return json(200, gradeFallback(essay));
  return json(200, grade);
}

/* ---------------- /api/quiz-generate ---------------- */
function quizSystem(topic, level, count) {
  return [
    "Bạn là giáo viên tiếng Anh tạo bộ câu hỏi quiz cho học viên Việt Nam.",
    `Chủ đề: "${topic}". Trình độ: ${level} (CEFR). Số câu cần tạo: ${count + 4}.`,
    "Trả lời DUY NHẤT bằng JSON hợp lệ, không thêm chữ nào ngoài JSON, đúng dạng:",
    "{\"title\": \"tiêu đề ngắn bằng tiếng Anh\", \"questions\": [ ... ]}",
    "Mỗi câu hỏi là một object thuộc một trong 6 dạng sau, trộn đều các dạng:",
    "1. mcq: {\"type\":\"mcq\",\"q\":\"câu hỏi\",\"options\":[\"a\",\"b\",\"c\",\"d\"],\"answer\":0,\"explain\":\"giải thích tiếng Việt\"} — options đúng 4 lựa chọn, answer là chỉ số 0-3 của đáp án đúng.",
    "2. type: {\"type\":\"type\",\"q\":\"câu hỏi\",\"answer\":\"đáp án ngắn\",\"accept\":[\"cách viết khác cũng đúng\"],\"explain\":\"...\"} — đáp án ngắn 1-4 từ.",
    "3. order: {\"type\":\"order\",\"q\":\"Put the words in order\",\"words\":[\"I\",\"went\",\"to\",\"school\",\"yesterday\"],\"explain\":\"...\"} — words là các từ của một câu đúng, PHẢI theo đúng thứ tự của câu đúng (trang web sẽ tự xáo trộn), 4-8 từ.",
    "4. match: {\"type\":\"match\",\"q\":\"Match the pairs\",\"pairs\":[[\"hot\",\"cold\"],[\"big\",\"small\"],[\"fast\",\"slow\"],[\"happy\",\"sad\"]],\"explain\":\"...\"} — đúng 4 cặp.",
    "5. fill: {\"type\":\"fill\",\"q\":\"She ___ to school by bus.\",\"bank\":[\"goes\",\"go\",\"went\",\"going\"],\"answer\":\"goes\",\"explain\":\"...\"} — q chứa đúng một chỗ trống ___, bank có 4 từ gồm đáp án, answer phải nằm trong bank.",
    "6. listen: {\"type\":\"listen\",\"say\":\"câu tiếng Anh ngắn để nghe\",\"answer\":\"câu đó\",\"accept\":[],\"explain\":\"...\"} — say là câu ngắn đúng trình độ.",
    "Quy tắc: nội dung tiếng Anh phải đúng trình độ " + level + " và đúng chủ đề; explain viết bằng tiếng Việt, 1 câu ngắn; không lặp câu hỏi; đáp án phải chắc chắn đúng.",
  ].join(" ");
}
function qStr(x, max) { return typeof x === "string" ? x.trim().slice(0, max) : ""; }
function validQuestion(raw) {
  if (!raw || typeof raw !== "object") return null;
  const type = qStr(raw.type, 10);
  const explain = qStr(raw.explain, 300);
  if (!explain) return null;
  if (type === "mcq") {
    const q = qStr(raw.q, 300);
    const options = Array.isArray(raw.options) ? raw.options.map((o) => qStr(o, 120)).filter(Boolean) : [];
    const answer = Number(raw.answer);
    if (!q || options.length !== 4 || !Number.isInteger(answer) || answer < 0 || answer > 3) return null;
    if (new Set(options.map((o) => o.toLowerCase())).size !== 4) return null;
    return { type, q, options, answer, explain };
  }
  if (type === "type") {
    const q = qStr(raw.q, 300), answer = qStr(raw.answer, 80);
    const accept = Array.isArray(raw.accept) ? raw.accept.map((a) => qStr(a, 80)).filter(Boolean).slice(0, 4) : [];
    if (!q || !answer) return null;
    return { type, q, answer, accept, explain };
  }
  if (type === "order") {
    let words = Array.isArray(raw.words) ? raw.words.map((w) => qStr(w, 40)).filter(Boolean) : [];
    if (words.length < 3 || words.length > 10) return null;
    const m = explain.match(/Câu đúng là:\s*(.+)/);
    if (m) {
      const tokens = m[1].replace(/[.!?]+$/, "").split(/\s+/).map((w) => w.trim()).filter(Boolean);
      const norm = (arr) => arr.map((w) => w.toLowerCase()).sort().join("|");
      if (tokens.length === words.length && norm(tokens) === norm(words)) words = tokens;
    }
    return { type, q: qStr(raw.q, 120) || "Put the words in order", words, explain };
  }
  if (type === "match") {
    const pairs = Array.isArray(raw.pairs)
      ? raw.pairs.map((p) => (Array.isArray(p) && p.length === 2 ? [qStr(p[0], 60), qStr(p[1], 60)] : null)).filter((p) => p && p[0] && p[1])
      : [];
    if (pairs.length !== 4) return null;
    return { type, q: qStr(raw.q, 120) || "Match the pairs", pairs, explain };
  }
  if (type === "fill") {
    const q = qStr(raw.q, 300);
    const bank = Array.isArray(raw.bank) ? raw.bank.map((w) => qStr(w, 60)).filter(Boolean) : [];
    const answer = qStr(raw.answer, 60);
    if (!q || !q.includes("___") || bank.length !== 4 || !bank.includes(answer)) return null;
    return { type, q, bank, answer, explain };
  }
  if (type === "listen") {
    const say = qStr(raw.say, 200);
    const answer = qStr(raw.answer, 200) || say;
    const accept = Array.isArray(raw.accept) ? raw.accept.map((a) => qStr(a, 200)).filter(Boolean).slice(0, 4) : [];
    if (!say || !answer) return null;
    return { type, say, answer, accept, explain };
  }
  return null;
}
function balanceMcq(questions) {
  let slot = 0;
  for (const q of questions) {
    if (q.type !== "mcq") continue;
    const target = slot % 4;
    slot += 1;
    if (q.answer !== target) {
      const tmp = q.options[target];
      q.options[target] = q.options[q.answer];
      q.options[q.answer] = tmp;
      q.answer = target;
    }
  }
  return questions;
}
function parsePack(text, count) {
  if (!text) return null;
  let s = String(text).trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) s = fenced[1].trim();
  const start = s.indexOf("{"), end = s.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let obj;
  try { obj = JSON.parse(s.slice(start, end + 1)); } catch { return null; }
  if (!Array.isArray(obj.questions)) return null;
  const seen = new Set();
  const questions = [];
  for (const raw of obj.questions) {
    const q = validQuestion(raw);
    if (!q) continue;
    const key = (q.q || q.say || "").toLowerCase();
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);
    questions.push(q);
    if (questions.length >= count) break;
  }
  if (questions.length < 5) return null;
  return { title: qStr(obj.title, 80) || "AI Quiz", questions: balanceMcq(questions) };
}
async function handleQuizGenerate(request, env) {
  if (request.method === "GET") return json(200, { ok: 1, ready: aiReady(env), max_count: 25 });
  if (request.method !== "POST") return json(405, { ok: false, error: "method_not_allowed" });
  let b;
  try { b = await aiReadBody(request); } catch { return json(400, { error: "bad", message: "Dữ liệu gửi lên không đúng định dạng." }); }
  const topic = qStr(b.topic, 120);
  const level = ["A1", "A2", "B1", "B2"].includes(String(b.level || "").toUpperCase())
    ? String(b.level).toUpperCase() : "A1";
  let count = parseInt(b.count, 10);
  if (!Number.isInteger(count)) count = 15;
  count = Math.max(5, Math.min(25, count));
  if (topic.length < 2) {
    return json(400, { error: "bad", message: "Mời nhập chủ đề (ví dụ: travel, food, past tense)." });
  }
  if (!aiRateOk(request, "quiz", 6, 20)) {
    return json(429, { error: "rate_limited", message: "Bạn tạo hơi nhanh, mời thử lại sau ít phút nhé." });
  }
  if (!aiReady(env)) {
    return json(503, { error: "not_configured", message: "Tính năng AI chưa bật — đang được chuẩn bị, mời bạn quay lại sau." });
  }
  const ai = await askAI(env, quizSystem(topic, level, count),
    [{ role: "user", text: "Tạo bộ câu hỏi ngay bây giờ." }],
    { temperature: 0.7, maxTokens: 4500, groqTimeout: 25000, geminiTimeout: 40000 });
  if (ai.status === "quota") return json(429, { error: "quota", message: "Hôm nay đã hết lượt tạo câu hỏi AI miễn phí, mời bạn quay lại sau 0:00 giờ." });
  const pack = ai.status === "ok" ? parsePack(ai.text, count) : null;
  if (!pack) return json(502, { error: "error", message: "AI chưa tạo được bộ câu hỏi, mời thử lại hoặc đổi chủ đề nhé." });
  return json(200, { ok: 1, pack });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Canonical host: old Pages subdomain -> davidlearning.com (exact host only,
    // so preview deployments on other *.pages.dev hosts are unaffected).
    if (url.hostname === "david-english-5w4.pages.dev") {
      url.protocol = "https:";
      url.hostname = "davidlearning.com";
      url.port = "";
      return Response.redirect(url.toString(), 301);
    }
    const path = url.pathname;
    if (path === "/api/ping") {
      if (request.method !== "GET") {
        return json(405, { ok: false, error: "method_not_allowed" });
      }
      return handlePing();
    }
    if (path === "/api/certificate") {
      if (request.method !== "POST") {
        return json(405, { ok: false, error: "method_not_allowed" });
      }
      return handleCertificatePost(request, env);
    }
    if (path === "/api/verify") {
      if (request.method !== "GET") {
        return json(405, { ok: false, error: "method_not_allowed" });
      }
      return handleVerifyGet(request, env);
    }
    if (path === "/api/chat") return handleChat(request, env);
    if (path === "/api/grade-writing") return handleGradeWriting(request, env);
    if (path === "/api/quiz-generate") return handleQuizGenerate(request, env);
    if (path.startsWith("/api/")) {
      return json(404, { ok: false, error: "not_found", message: "Không có endpoint này." });
    }
    // Mọi request khác: phục vụ file tĩnh của site như Pages vẫn làm.
    return env.ASSETS.fetch(request);
  },
};
