/* functions/api/verify.js — Xác minh mã chứng chỉ (David English).
   GET ?id=DE-C1-2026-XXXXXX -> {ok, name, level, levelName, score, total, date, code}
   hoặc 404 {ok:false, error:"not_found"}. KHÔNG trả email (riêng tư).
   KV binding: env.DE_CERTS. Chưa bind KV -> 503 rõ ràng. */
function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export async function onRequestGet({ request, env }) {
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

export async function onRequest({ request, env }) {
  if (request.method === "GET") return onRequestGet({ request, env });
  return json(405, { ok: false, error: "method_not_allowed" });
}
