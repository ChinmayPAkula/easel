import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";

const COOKIE = "easel_session";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_FAILS = 10; // wrong tries per address
const FAIL_WINDOW_MS = 15 * 60 * 1000;

// One shared login. The cookie holds an expiry time plus a signature only this server can make.
export function createAuth({ id, password }) {
  // Built from the password, so logins survive a restart and changing the password ends them all.
  const secret = scryptSync(password, "easel-session", 32);
  const fails = new Map(); // address -> { count, until }

  const sign = (expires) => createHmac("sha256", secret).update(expires).digest("hex");

  function isLoggedIn(req) {
    const cookie = req.headers.cookie?.split("; ").find((c) => c.startsWith(`${COOKIE}=`));
    const [expires, signature] = cookie?.slice(COOKIE.length + 1).split(".") ?? [];
    return Boolean(signature) && same(signature, sign(expires)) && Number(expires) > Date.now();
  }

  function logIn(req, res) {
    const now = Date.now();
    const visitor = addressOf(req);
    for (const [address, f] of fails) if (f.until < now) fails.delete(address);
    const record = fails.get(visitor) ?? { count: 0, until: now + FAIL_WINDOW_MS };
    if (record.count >= MAX_FAILS) {
      return res.status(429).json({ code: "wait", error: "Too many tries. Wait 15 minutes, then try again." });
    }
    // Check both every time, so a wrong ID and a wrong password look the same.
    const idOk = same(req.body?.id, id);
    const passwordOk = same(req.body?.password, password);
    if (!idOk || !passwordOk) {
      record.count++;
      fails.set(visitor, record);
      return res.status(401).json({ code: "wrong", error: "Check both and try again." });
    }
    fails.delete(visitor);
    const expires = String(now + SESSION_MS);
    res.cookie(COOKIE, `${expires}.${sign(expires)}`, { ...cookieOptions(req), maxAge: SESSION_MS });
    res.json({ ok: true });
  }

  function logOut(req, res) {
    res.clearCookie(COOKIE, cookieOptions(req));
    res.json({ ok: true });
  }

  function requireLogin(req, res, next) {
    if (isLoggedIn(req)) return next();
    res.status(401).json({ code: "login", error: "Please log in." });
  }

  // Lets us recognise photo links we handed out, so nobody can send the agent any other address.
  const signPhoto = (url) => sign(`photo:${url}`);
  const isOurPhoto = (photo) => typeof photo?.url === "string" && same(photo.signature, signPhoto(photo.url));

  return { signPhoto, isOurPhoto, isLoggedIn, logIn, logOut, requireLogin };
}

// Render sits behind Cloudflare, so req.ip can be a proxy shared by many visitors. Without this,
// one person's wrong passwords could lock everyone out. Only trusted on Render: elsewhere it can be faked.
const addressOf = (req) => (process.env.RENDER && req.get("cf-connecting-ip")) || req.ip;

// httpOnly: page scripts cannot read it. strict: other websites cannot use it.
const cookieOptions = (req) => ({ httpOnly: true, sameSite: "strict", secure: req.secure, path: "/" });

// Compares in constant time. Hashing first makes both sides the same length.
function same(a, b) {
  const hash = (value) => createHash("sha256").update(String(value ?? "")).digest();
  return timingSafeEqual(hash(a), hash(b));
}
