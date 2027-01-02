// deco mojico：静的ファイル（public/）の配信、いま使っている人数、シールブック
//  /api/presence … WebSocket で接続中の人数 {"n":数} を全員に配る
//  /api/book/*   … シールブック（シールの保存・移動・削除、ページ、リアルタイム更新）
//  /book         … シールブックの画面（public/book.html）
//  /api/share    … リンクで共有（作品を預かって短縮アドレスにする）　/s/<id> … 短縮アドレス（アプリを開いて作品を読み込む）
//  /beta/        … β版（v11）。パスワード（シークレット BETA_PASS）を入れた人だけ開ける

export class Presence {
  constructor(state) { this.state = state; }
  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return json({ n: this.state.getWebSockets().length });
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.state.acceptWebSocket(server);
    this.broadcast();
    return new Response(null, { status: 101, webSocket: client });
  }
  broadcast(leaving) {
    const list = this.state.getWebSockets().filter((w) => w !== leaving);
    const msg = JSON.stringify({ n: list.length });
    for (const w of list) { try { w.send(msg); } catch (e) {} }
  }
  async webSocketMessage(ws, message) {
    if (message === "ping") { try { ws.send(JSON.stringify({ n: this.state.getWebSockets().length })); } catch (e) {} }
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 ? 1000 : code, "bye"); } catch (e) {} this.broadcast(ws); }
  async webSocketError(ws) { this.broadcast(ws); }
}

/* ---------------- シールブック ---------------- */
const LIMIT = {
  png: 1_500_000,        // 1枚の画像の上限（バイト）
  data: 400_000,         // 貼り直し用データ（デコモジコのオブジェクト）の上限
  perPage: 400,          // 1ページに貼れる枚数
  perHour: 30,           // 1つのIPから1時間に貼れる枚数
  pages: 60,
};
const BOARD = { w: 1600, h: 1100 };   // 台紙の大きさ（座標の基準）

function json(o, status = 200, extra = {}) {
  return new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });
}
const err = (m, status = 400) => json({ error: m }, status);
const rid = () => [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(36).padStart(2, "0")).join("").slice(0, 14);
const num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, n);
const b64ToBytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function hashPass(pass, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
  return hex(bits);
}
function same(a, b) { // 長さに関係なく比べる（時間差で推測されにくく）
  a = String(a || ""); b = String(b || "");
  let r = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return r === 0;
}

export class Book {
  constructor(state, env) {
    this.state = state; this.env = env; this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS pages(id TEXT PRIMARY KEY, name TEXT, ord INTEGER, bg TEXT)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS stickers(id TEXT PRIMARY KEY, page TEXT, x REAL, y REAL, rot REAL, sc REAL, z INTEGER, w INTEGER, h INTEGER, name TEXT, ph TEXT, salt TEXT, ip TEXT, at INTEGER, data TEXT)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS imgs(id TEXT PRIMARY KEY, png BLOB)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS posts(ip TEXT, at INTEGER)`);
    if (!this.sql.exec(`SELECT COUNT(*) AS n FROM pages`).one().n) {
      this.sql.exec(`INSERT INTO pages(id,name,ord,bg) VALUES (?,?,?,?)`, "p1", "みんなのシール", 1, "dot");
    }
  }
  isAdmin(req) { const k = String(this.env.ADMIN_KEY || "").trim(); if (!k) return false; let h = req.headers.get("x-admin-key") || ""; try { h = decodeURIComponent(h); } catch (e) {} return same(h.trim(), k); }
  pages() { return this.sql.exec(`SELECT id,name,ord,bg FROM pages ORDER BY ord,id`).toArray(); }
  pub(s) { return { id: s.id, page: s.page, x: s.x, y: s.y, rot: s.rot, sc: s.sc, z: s.z, w: s.w, h: s.h, name: s.name, at: s.at, lock: !!s.ph }; }
  one(id) { const r = this.sql.exec(`SELECT * FROM stickers WHERE id=?`, id).toArray(); return r[0] || null; }
  send(o) { const m = JSON.stringify(o); for (const w of this.state.getWebSockets()) { try { w.send(m); } catch (e) {} } }
  async canEdit(req, s, body) {
    if (this.isAdmin(req)) return true;
    if (!s.ph) return false;
    const p = str(body && body.pass, 64);
    return !!p && same(await hashPass(p, s.salt), s.ph);
  }

  async fetch(req) {
    const url = new URL(req.url), path = url.pathname.replace(/^\/api\/book/, "") || "/", M = req.method;
    try {
      if (path === "/live") {
        if (req.headers.get("Upgrade") !== "websocket") return err("websocket only", 426);
        const [client, server] = Object.values(new WebSocketPair());
        this.state.acceptWebSocket(server);
        return new Response(null, { status: 101, webSocket: client });
      }
      if (path === "/state" && M === "GET") {
        const pages = this.pages(), page = str(url.searchParams.get("page"), 40) || (pages[0] && pages[0].id);
        const st = this.sql.exec(`SELECT * FROM stickers WHERE page=? ORDER BY z,at`, page).toArray().map((s) => this.pub(s));
        return json({ board: BOARD, pages, page, stickers: st, limits: { perPage: LIMIT.perPage } });
      }
      let m;
      if ((m = path.match(/^\/img\/([a-z0-9]+)$/)) && M === "GET") {
        const r = this.sql.exec(`SELECT png FROM imgs WHERE id=?`, m[1]).toArray()[0];
        if (!r) return err("not found", 404);
        return new Response(r.png, { headers: { "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
      }
      if ((m = path.match(/^\/data\/([a-z0-9]+)$/)) && M === "GET") {
        const s = this.one(m[1]); if (!s) return err("not found", 404);
        return new Response(s.data || "null", { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=3600" } });
      }
      if (path === "/admin" && M === "POST") { if (!String(this.env.ADMIN_KEY || "").trim()) return err("管理用のキー（ADMIN_KEY）が Worker に設定されていません。Cloudflare の「設定」→「変数とシークレット」で設定してください", 403); return this.isAdmin(req) ? json({ ok: true }) : err("キーが違います", 403); }
      if (M !== "POST") return err("not found", 404);
      const body = await req.json().catch(() => ({}));

      if (path === "/stickers") {
        const page = str(body.page, 40);
        if (!this.sql.exec(`SELECT id FROM pages WHERE id=?`, page).toArray().length) return err("ページが見つかりません", 404);
        if (this.sql.exec(`SELECT COUNT(*) AS n FROM stickers WHERE page=?`, page).one().n >= LIMIT.perPage) return err("このページはいっぱいです。別のページに貼ってください", 409);
        const ip = req.headers.get("x-ip") || "?", now = Date.now();
        this.sql.exec(`DELETE FROM posts WHERE at<?`, now - 3600_000);
        if (!this.isAdmin(req) && this.sql.exec(`SELECT COUNT(*) AS n FROM posts WHERE ip=?`, ip).one().n >= LIMIT.perHour) return err("貼る回数が多すぎます。しばらくしてからもう一度どうぞ", 429);
        const b64 = String(body.png || "").replace(/^data:image\/png;base64,/, "");
        if (b64.length > LIMIT.png * 1.37) return err("画像が大きすぎます", 413);
        const png = b64ToBytes(b64);
        if (png.length < 60 || png[0] !== 0x89 || png[1] !== 0x50 || png[2] !== 0x4e || png[3] !== 0x47) return err("PNG画像ではありません");
        const data = typeof body.data === "string" ? body.data : JSON.stringify(body.data || null);
        if (data.length > LIMIT.data) return err("データが大きすぎます", 413);
        const id = rid(), pass = str(body.pass, 64), salt = pass ? rid() : null, ph = pass ? await hashPass(pass, salt) : null;
        const z = (this.sql.exec(`SELECT MAX(z) AS z FROM stickers WHERE page=?`, page).one().z || 0) + 1;
        const s = { id, page, x: num(body.x, 0, BOARD.w, BOARD.w / 2), y: num(body.y, 0, BOARD.h, BOARD.h / 2), rot: num(body.rot, -180, 180, 0), sc: num(body.sc, 0.1, 4, 1), z, w: Math.round(num(body.w, 4, 2000, 200)), h: Math.round(num(body.h, 4, 2000, 200)), name: str(body.name, 24), ph, salt, ip, at: now, data };
        this.sql.exec(`INSERT INTO imgs(id,png) VALUES (?,?)`, id, png.buffer);
        this.sql.exec(`INSERT INTO stickers(id,page,x,y,rot,sc,z,w,h,name,ph,salt,ip,at,data) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, s.id, s.page, s.x, s.y, s.rot, s.sc, s.z, s.w, s.h, s.name, s.ph, s.salt, s.ip, s.at, s.data);
        this.sql.exec(`INSERT INTO posts(ip,at) VALUES (?,?)`, ip, now);
        this.send({ t: "add", s: this.pub(s) });
        return json({ ok: true, sticker: this.pub(s) });
      }
      if ((m = path.match(/^\/stickers\/([a-z0-9]+)\/(move|delete)$/))) {
        const s = this.one(m[1]); if (!s) return err("シールが見つかりません", 404);
        if (!(await this.canEdit(req, s, body))) return err(s.ph ? "パスワードが違います" : "このシールは管理者だけが動かせます", 403);
        if (m[2] === "delete") {
          this.sql.exec(`DELETE FROM stickers WHERE id=?`, s.id); this.sql.exec(`DELETE FROM imgs WHERE id=?`, s.id);
          this.send({ t: "del", id: s.id, page: s.page }); return json({ ok: true });
        }
        const z = body.front ? (this.sql.exec(`SELECT MAX(z) AS z FROM stickers WHERE page=?`, s.page).one().z || 0) + 1 : s.z;
        const n = { x: num(body.x, 0, BOARD.w, s.x), y: num(body.y, 0, BOARD.h, s.y), rot: num(body.rot, -180, 180, s.rot), sc: num(body.sc, 0.1, 4, s.sc), z };
        this.sql.exec(`UPDATE stickers SET x=?,y=?,rot=?,sc=?,z=? WHERE id=?`, n.x, n.y, n.rot, n.sc, n.z, s.id);
        const pub = this.pub(Object.assign(s, n)); this.send({ t: "move", s: pub }); return json({ ok: true, sticker: pub });
      }
      if (path === "/pages") {
        if (!this.isAdmin(req)) return err("管理者だけが使えます", 403);
        const act = body.act;
        if (act === "add") {
          if (this.pages().length >= LIMIT.pages) return err("ページが多すぎます", 409);
          const id = "p" + rid().slice(0, 8), ord = (this.sql.exec(`SELECT MAX(ord) AS o FROM pages`).one().o || 0) + 1;
          this.sql.exec(`INSERT INTO pages(id,name,ord,bg) VALUES (?,?,?,?)`, id, str(body.name, 30) || "新しいページ", ord, str(body.bg, 20) || "dot");
        } else if (act === "rename") {
          this.sql.exec(`UPDATE pages SET name=?, bg=COALESCE(?,bg) WHERE id=?`, str(body.name, 30) || "ページ", body.bg ? str(body.bg, 20) : null, str(body.id, 40));
        } else if (act === "delete") {
          if (this.pages().length <= 1) return err("最後のページは消せません", 409);
          const id = str(body.id, 40);
          for (const r of this.sql.exec(`SELECT id FROM stickers WHERE page=?`, id).toArray()) this.sql.exec(`DELETE FROM imgs WHERE id=?`, r.id);
          this.sql.exec(`DELETE FROM stickers WHERE page=?`, id); this.sql.exec(`DELETE FROM pages WHERE id=?`, id);
        } else return err("不明な操作です");
        const pages = this.pages(); this.send({ t: "pages", pages }); return json({ ok: true, pages });
      }
      return err("not found", 404);
    } catch (e) {
      return err("サーバーで問題が起きました", 500);
    }
  }
  async webSocketMessage(ws, m) { if (m === "ping") { try { ws.send('{"t":"pong"}'); } catch (e) {} } }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 ? 1000 : code, "bye"); } catch (e) {} }
}


// リンクで共有：作品ファイル（DECOMOJICO/… の .decomoji と同じ中身）を預かり、短いIDを返す
const SHARE = { max: 2 * 1024 * 1024, perHour: 30 };
const B62 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
function sid(n) { const b = crypto.getRandomValues(new Uint8Array(n)); let s = ""; for (const x of b) s += B62[x % 62]; return s; }
export class Share {
  constructor(state, env) {
    this.state = state; this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS links(id TEXT PRIMARY KEY, data BLOB, size INTEGER, ip TEXT, at INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS posts(ip TEXT, at INTEGER)`);
  }
  async fetch(req) {
    const url = new URL(req.url), M = req.method;
    try {
      let m;
      if ((m = url.pathname.match(/^\/api\/share\/([A-Za-z0-9]{6,24})$/)) && M === "GET") {
        const r = this.sql.exec(`SELECT data FROM links WHERE id=?`, m[1]).toArray()[0];
        if (!r) return err("not found", 404);
        return new Response(r.data, { headers: { "content-type": "application/octet-stream", "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff" } });
      }
      if (url.pathname === "/api/share" && M === "POST") {
        const ip = req.headers.get("x-ip") || "?", now = Date.now();
        this.sql.exec(`DELETE FROM posts WHERE at<?`, now - 3600_000);
        if (this.sql.exec(`SELECT COUNT(*) AS n FROM posts WHERE ip=?`, ip).one().n >= SHARE.perHour) return err("短縮アドレスを作る回数が多すぎます。しばらくしてからもう一度どうぞ", 429);
        const buf = new Uint8Array(await req.arrayBuffer());
        if (buf.length > SHARE.max) return err("作品が大きすぎます（2MBまで）。画像を減らすか、ファイルで保存して送ってください", 413);
        const head = new TextDecoder().decode(buf.slice(0, 11));
        if (buf.length < 16 || head !== "DECOMOJICO/") return err("deco mojico の作品ではないようです");
        let id = sid(8); while (this.sql.exec(`SELECT id FROM links WHERE id=?`, id).toArray().length) id = sid(8);
        this.sql.exec(`INSERT INTO links(id,data,size,ip,at) VALUES (?,?,?,?,?)`, id, buf.buffer, buf.length, ip, now);
        this.sql.exec(`INSERT INTO posts(ip,at) VALUES (?,?)`, ip, now);
        return json({ ok: true, id });
      }
      return err("not found", 404);
    } catch (e) { return err("サーバーで問題が起きました", 500); }
  }
}

// ===== β版（/beta/）：パスワードを知っている人だけ開ける =====
// パスワードはコードに書かず、Cloudflare の Worker の「設定」→「変数とシークレット」に
// 名前 BETA_PASS（種類：シークレット）で入れる。BETA_PASS を消すと、β版はだれも開けなくなる。
// 一度パスワードを入れたブラウザは30日間そのまま開ける。パスワードを変えると、全員もう一度入れ直しになる。
async function betaToken(pass) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("decomojico-beta:" + pass));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function cookieOf(req, name) {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return m ? m[1] : "";
}
const BETA_HDR = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "x-frame-options": "DENY" };
function betaPage(kind, next, status) {
  const msg = { bad: ["パスワードが違います。", "The password is not correct."], off: ["β版はいま公開していません。", "The beta is not open right now."] }[kind];
  const nx = String(next || "/beta/").replace(/[^A-Za-z0-9/_.#=-]/g, "");
  const form = kind === "off" ? "" : `<form method="post" action="/beta/login"><input type="hidden" name="next" value="${nx}">
<label for="p">パスワード <span>Password</span></label><input id="p" name="p" type="password" autocomplete="current-password" required autofocus>
<button type="submit">開く <span>Open</span></button></form>`;
  return new Response(`<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>deco mojico β</title><link rel="icon" href="/favicon-64.png"><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;background:linear-gradient(135deg,#c9d6ff,#e2c4f3 50%,#ffd1e8);color:#1d1d2b;padding:16px}
.box{width:min(380px,100%);background:rgba(255,255,255,.86);border-radius:20px;padding:28px 26px;box-shadow:0 20px 60px rgba(40,20,80,.25)}
h1{margin:0 0 4px;font-size:24px}h1 b{color:#7c4dff}p{margin:0 0 18px;font-size:13px;line-height:1.6;color:#555}
label{display:block;font-size:13px;font-weight:700;margin-bottom:6px}label span,button span{font-weight:400;opacity:.7;margin-left:4px;font-size:12px}
input{width:100%;font:inherit;font-size:16px;padding:11px 12px;border:1px solid #ccc;border-radius:10px;margin-bottom:14px}
button{width:100%;border:0;border-radius:999px;padding:12px;font:inherit;font-weight:700;color:#fff;background:linear-gradient(90deg,#7c4dff,#e040fb);cursor:pointer}
.err{color:#c0392b;font-weight:700}a{color:#7c4dff}
</style></head><body><div class="box"><h1>deco<b>.</b>mojico <b>β</b></h1>
<p>${msg ? `<span class="err">${msg[0]}</span><br>${msg[1]}<br>` : "β版を開くにはパスワードを入れてください。<br>Enter the password to open the beta.<br>"}いまの版は <a href="/">deco.mojico.ai</a> で使えます。</p>${form}</div></body></html>`, { status, headers: BETA_HDR });
}
async function betaGate(request, env, url) {
  const pass = String(env.BETA_PASS || "").trim();
  if (!pass) return betaPage("off", "", 503);
  const path = url.pathname;
  if (path === "/beta") return Response.redirect(new URL("/beta/" + url.search + url.hash, url).toString(), 301);
  const tok = await betaToken(pass);
  if (path === "/beta/login") {
    if (request.method !== "POST") return Response.redirect(new URL("/beta/", url).toString(), 302);
    let p = "", next = "/beta/";
    try { const f = await request.formData(); p = String(f.get("p") || ""); next = String(f.get("next") || "/beta/"); } catch (e) {}
    if (!/^\/beta\/[A-Za-z0-9/_.-]*$/.test(next)) next = "/beta/";
    if (!same(p.trim(), pass)) { await new Promise((r) => setTimeout(r, 900)); return betaPage("bad", next, 401); }
    return new Response(null, { status: 303, headers: { location: next, "cache-control": "no-store",
      "set-cookie": `dmbeta=${tok}; Path=/beta; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax` } });
  }
  if (path === "/beta/logout") {
    return new Response(null, { status: 303, headers: { location: "/beta/", "set-cookie": "dmbeta=; Path=/beta; Max-Age=0; HttpOnly; Secure; SameSite=Lax" } });
  }
  if (!same(cookieOf(request, "dmbeta"), tok)) return betaPage("", path, 401);
  // 短縮アドレス（β版で作ったもの）：/beta/s/<id> → β版を開いて作品を読み込む
  { const sm = path.match(/^\/beta\/s\/([A-Za-z0-9]{6,24})\/?$/); if (sm) return Response.redirect(new URL("/beta/#s=" + sm[1], url).toString(), 302); }
  // β版のフォルダにないファイル（テンプレート・効果音・アイコンなど）は、v10 と同じものを使う
  let res = await env.ASSETS.fetch(request);
  if (res.status === 404 && path.length > 6) res = await env.ASSETS.fetch(new Request(new URL(path.slice(5) + url.search, url), request));
  const h = new Headers(res.headers); h.set("x-robots-tag", "noindex, nofollow"); h.set("cache-control", "private, no-cache");
  return new Response(res.body, { status: res.status, headers: h });
}

const OG_KEYS = new Set(["kawaii", "cool", "business", "wa", "party", "retro", "luxury", "natural", "neon", "pastel", "wa-modern", "showa", "comic", "soda", "black-gold", "chalkboard", "rainbow", "space"]);

export default {
  async fetch(request, env) {
    // 旧バージョン（/v9/）のページからの /v9/api/…（シールブック・人数）は、/api/… と同じに扱う
    { const u0 = new URL(request.url); if (u0.pathname.startsWith("/v9/api/")) { u0.pathname = u0.pathname.slice(3); request = new Request(u0, request); } }
    const url = new URL(request.url);
    // β版（/beta/）はパスワードを確かめてから出す
    if (url.pathname === "/beta" || url.pathname.startsWith("/beta/")) return betaGate(request, env, url);
    // 前のアドレス（workers.dev）：作品と設定はアドレスごとにブラウザへ保存されるので、単純に転送すると前の作品が開けなくなる。
    // トップ（/）では move.html を出し、このアドレスに残っている作品と設定を持って deco.mojico.ai へ移る（何もなければそのまま移る）。
    // /index.html はこれまでどおりアプリを開く（このアドレスのまま使いたいとき用）。どちらも検索には載せない。
    const OLD = url.hostname.endsWith(".workers.dev");
    if (OLD && (url.pathname === "/" || url.pathname === "/index.html") && (request.method === "GET" || request.method === "HEAD")) {
      const res = await env.ASSETS.fetch(new Request(new URL(url.pathname === "/" ? "/move.html" : "/", url), request));
      const h = new Headers(res.headers); h.set("x-robots-tag", "noindex"); h.set("cache-control", "no-store");
      return new Response(res.body, { status: res.status, headers: h });
    }
    // 前のアドレスから送られた作品と設定を受け取り、取り込みページに埋め込んで返す（サーバーには保存しない）。/move だと move.html と重なるので /api/move
    if (url.pathname === "/api/move") {
      if (request.method !== "POST") return Response.redirect(new URL("/", url).toString(), 302);
      const origin = request.headers.get("origin") || "";
      if (!/^https:\/\/decomojico\.[a-z0-9-]+\.workers\.dev$/.test(origin)) return err("forbidden", 403);
      if (Number(request.headers.get("content-length") || 0) > 60_000_000) return err("too large", 413);
      let raw = "";
      try { const f = await request.formData(); raw = String(f.get("data") || ""); } catch (e) { return err("bad request"); }
      let d; try { d = JSON.parse(raw); } catch (e) { return err("bad data"); }
      if (!d || d.from !== origin) return err("bad data");
      const page = await env.ASSETS.fetch(new Request(new URL("/import.html", url)));
      const safe = JSON.stringify(d).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
      const out = new HTMLRewriter().on("head", { element(e) { e.append(`<script id="movedata" type="application/json">${safe}</script>`, { html: true }); } }).transform(page);
      const h = new Headers(out.headers); h.set("cache-control", "no-store"); h.set("x-robots-tag", "noindex");
      return new Response(out.body, { status: 200, headers: h });
    }
    // ?og=kawaii などでシェアしたときの画像を切り替える（中身は同じアプリ）
    if ((url.pathname === "/" || url.pathname === "/index.html") && (request.method === "GET" || request.method === "HEAD")) {
      const res = await env.ASSETS.fetch(new Request(new URL("/", url), request));
      const k = (url.searchParams.get("og") || "").toLowerCase();
      if (!OG_KEYS.has(k) || !res.ok) return res;
      const img = "https://deco.mojico.ai/og/" + k + ".png";
      const out = new HTMLRewriter()
        .on('meta[property="og:image"]', { element(e) { e.setAttribute("content", img); } })
        .on('meta[property="og:url"]', { element(e) { e.setAttribute("content", "https://deco.mojico.ai/?og=" + k); } })
        .transform(res);
      const h = new Headers(out.headers); h.set("cache-control", "public, max-age=300");
      return new Response(out.body, { status: out.status, headers: h });
    }
    // 短縮アドレス：/s/<id> → アプリを開いて、預かった作品を読み込む
    { const sm = url.pathname.match(/^\/s\/([A-Za-z0-9]{6,24})\/?$/); if (sm) return Response.redirect(new URL("/#s=" + sm[1], url).toString(), 302); }
    if (url.pathname === "/api/share" || url.pathname.startsWith("/api/share/")) {
      const cors = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400" };
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
      const h = new Headers(request.headers); h.set("x-ip", request.headers.get("cf-connecting-ip") || "?");
      const res = await env.SHARE.get(env.SHARE.idFromName("global")).fetch(new Request(request, { headers: h }));
      const rh = new Headers(res.headers); for (const k in cors) rh.set(k, cors[k]);
      return new Response(res.body, { status: res.status, headers: rh });
    }
    if (url.pathname === "/api/presence") {
      return env.PRESENCE.get(env.PRESENCE.idFromName("global")).fetch(request);
    }
    if (url.pathname.startsWith("/api/book")) {
      // 書き込みは同じサイトからだけ受け付ける（ほかのサイトから勝手に貼られないように）
      if (request.method === "POST") {
        const o = request.headers.get("origin");
        if (o && new URL(o).host !== url.host) return err("forbidden", 403);
      }
      const h = new Headers(request.headers);
      h.set("x-ip", request.headers.get("cf-connecting-ip") || "?");
      return env.BOOK.get(env.BOOK.idFromName("global")).fetch(new Request(request, { headers: h }));
    }
    return env.ASSETS.fetch(request);
  },
};
