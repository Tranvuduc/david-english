/* functions/api/ping.js — Endpoint kiểm tra Pages Functions có chạy không.
   GET -> {ok:true, functions:"live", time}. Dùng để kiểm chứng xem thư mục
   functions/ trong gói Direct Upload có thực thi được trên Cloudflare Pages
   hay không, trước khi dựa vào Functions cho luồng chứng chỉ. */
export async function onRequest() {
  return new Response(
    JSON.stringify({ ok: true, functions: "live", time: new Date().toISOString() }),
    { headers: { "Content-Type": "application/json; charset=utf-8" } },
  );
}
