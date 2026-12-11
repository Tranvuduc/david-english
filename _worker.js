/* _worker.js — David English Pages Worker (advanced mode).
   Cloudflare Direct Upload KHÔNG biên dịch thư mục functions/ (đã kiểm chứng
   2026-12-12: /api/ping trả về HTML trang chủ), nhưng hỗ trợ _worker.js.
   File này là nguồn duy nhất cho logic chứng chỉ; thư mục functions/ đã gỡ.
   Route /api/* -> logic chứng chỉ; còn lại forward sang static assets
   (env.ASSETS.fetch) để toàn site tĩnh chạy như cũ.
   KV binding: env.DE_CERTS (namespace "de-certs"). Chưa bind KV -> 503 rõ ràng.
   Email: SendGrid Free qua env.SENDGRID_API_KEY + env.SENDGRID_FROM.
   Chưa cấu hình key -> vẫn cấp mã, email_status "not_configured" (không chặn
   người học). Gửi lỗi -> vẫn trả mã + link xác minh, email_status "failed". */
const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/* Danh sách bài thật của từng cấp — PHẢI khớp assets/progress.js LESSON_ORDER.
   verify-de.py kiểm tra khớp này ở mỗi giai đoạn. */
const LEVEL_LESSONS = {
  c1: [
    "/hoc/c1/dam-phan-trong-cong-viec.html",
    "/hoc/c1/dan-dat-cuoc-hop.html",
    "/hoc/c1/doc-so-lieu-va-xu-huong.html",
    "/hoc/c1/thuyet-phuc-va-tranh-luan.html",
    "/hoc/c1/thay-doi-trong-cong-ty.html",
    "/hoc/c1/van-hoa-va-truyen-thong.html",
    "/hoc/c1/tien-bac-va-tuong-lai.html",
    "/hoc/c1/on-tap-thuyet-trinh-cuoi-cap.html",
  ],
  c2: [
    "/hoc/c2/viet-hoc-thuat-chinh-xac.html",
    "/hoc/c2/tranh-luan-tinh-te.html",
    "/hoc/c2/hai-huoc-cham-biem-va-ham-y.html",
    "/hoc/c2/nghien-cuu-va-bang-chung.html",
    "/hoc/c2/dam-phan-cap-cao.html",
    "/hoc/c2/dien-thuyet-truoc-dam-dong.html",
    "/hoc/c2/van-ban-phuc-tap.html",
    "/hoc/c2/on-tap-bai-noi-cuoi-cap.html",
  ],
};
const LEVEL_NAMES = {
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

/* POST /api/certificate {name, email, level, lessonsDone:[...paths], quiz:{score,total,date}}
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
  // Kiểm tra điều kiện hoàn thành (chống gian lận tối thiểu, plan §5.2):
  const lessonsDone = Array.isArray(body.lessonsDone) ? body.lessonsDone : [];
  const missing = LEVEL_LESSONS[level].filter((p) => !lessonsDone.includes(p));
  if (missing.length > 0) {
    return json(403, {
      ok: false,
      error: "lessons_incomplete",
      message: `Bạn chưa đánh dấu học xong đủ ${LEVEL_LESSONS[level].length} bài ${level.toUpperCase()} (còn thiếu ${missing.length} bài).`,
      missing,
    });
  }
  const quiz = body.quiz && typeof body.quiz === "object" ? body.quiz : {};
  const score = Number(quiz.score);
  const total = Number(quiz.total);
  if (!Number.isFinite(score) || total !== PASS_TOTAL || score < PASS_SCORE || score > total) {
    return json(403, {
      ok: false,
      error: "quiz_not_passed",
      message: `Bài kiểm tra cuối cấp ${level.toUpperCase()} cần đạt ít nhất ${PASS_SCORE}/${PASS_TOTAL} (80%).`,
    });
  }
  // Rate-limit: tối đa 3 lần cấp/ngày cho mỗi email (kể cả xin lại).
  const today = new Date().toISOString().slice(0, 10);
  const emailHash = await sha256Hex(email);
  const rateKey = `rate:${email}:${today}`;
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
    date: today,
    emailHash,
  };
  await kv.put(`cert:${code}`, JSON.stringify(record));
  await kv.put(indexKey, code);
  await kv.put(rateKey, String(rateCount + 1), { expirationTtl: 86400 });
  // Gửi email (nếu đã cấu hình SendGrid; chưa thì không chặn).
  let emailStatus = "not_configured";
  const apiKey = env.SENDGRID_API_KEY;
  const from = env.SENDGRID_FROM;
  if (apiKey && from) {
    try {
      const verifyUrl = `https://david-english-5w4.pages.dev/chung-chi/?id=${code}`;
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
    date: rec.date,
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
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
    if (path.startsWith("/api/")) {
      return json(404, { ok: false, error: "not_found", message: "Không có endpoint này." });
    }
    // Mọi request khác: phục vụ file tĩnh của site như Pages vẫn làm.
    return env.ASSETS.fetch(request);
  },
};
