// Drives the real server and routes with a fake agent: no key, no cost.
import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { pickModel } from "../src/agent.js";
import { createFakeAgent } from "./fake-agent.js";

console.error = () => {}; // the error cases below log on purpose
const fake = createFakeAgent();
const server = createApp(() => fake, { id: "shop", password: "right-password" }).listen(0, "127.0.0.1");
await new Promise((ready) => server.once("listening", ready));
test.after(() => server.close());

const base = () => `http://127.0.0.1:${server.address().port}`;
let cookie = "";
async function api(path, body, as = cookie) {
  const headers = { Cookie: as, "Content-Type": "application/json" };
  const res = await fetch(base() + path, !body ? { headers } : {
    method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: res.status, data: await res.json(), cookie: res.headers.get("set-cookie") };
}

test("nothing works without logging in", async () => {
  assert.equal((await api("/api/messages", { prompt: "a mug", key: "no-login" })).data.code, "login");
  assert.equal((await api("/api/responses/resp_1")).status, 401);
  assert.equal((await api("/api/responses/resp_1/cancel", {})).status, 401);
  assert.equal(fake.log.created, 0);
  const page = await (await fetch(base() + "/")).text(); // visitors get the home page, not the chat
  assert.match(page, /home-page/);
  assert.equal((await fetch(base() + "/")).headers.get("cache-control"), "no-store");
  assert.equal((await fetch(base() + "/style.css")).headers.get("cache-control"), "no-cache"); // updates show at once
  assert.doesNotMatch(page, /id="composer"/);
});

test("wrong or forged logins fail, the right one works", async () => {
  for (const body of [{ id: "shop", password: "x" }, { id: "x", password: "right-password" }, {}, { id: ["shop"], password: {} }]) {
    assert.equal((await api("/api/login", body)).status, 401);
  }
  const good = await api("/api/login", { id: "shop", password: "right-password" });
  assert.match(good.cookie, /HttpOnly/);
  assert.match(good.cookie, /SameSite=Strict/);
  const [value] = good.cookie.split(";");
  const later = value.replace(/=\d+/, "=9999999999999");
  for (const bad of [later, value.slice(0, -1), "easel_session=", "easel_session=1.2"]) {
    assert.equal((await api("/api/responses/resp_1", null, bad)).status, 401);
  }
  cookie = value; // the tests below are logged in
});
let n = 0;
async function runToEnd(prompt, extra = {}) {
  let { data } = await api("/api/messages", { prompt, key: `key-${++n}`, ...extra });
  for (let i = 0; i < 10 && data.state === "working"; i++) ({ data } = await api(`/api/responses/${data.id}`));
  return data;
}

test("makes an image, hides the stale approval text, and names the model", async () => {
  const view = await runToEnd("a mug");
  assert.equal(view.state, "completed");
  assert.deepEqual(view.images, [{ url: "https://example.com/a.png", model: "fal-ai/flux/schnell" }]);
  assert.equal(view.text, "");
  assert.equal(fake.log.requests.at(-1).fal.generation_settings_overrides.reviewBeforeGenerating, true);
});

test("approves an edit on Nano Banana", async () => {
  const view = await runToEnd("edit the background");
  assert.equal(view.state, "completed");
  assert.equal(view.images[0].model, "google/nano-banana-2.1/edit");
});

for (const prompt of ["wrong model", "expensive", "expensive edit", "no name", "no estimate"]) {
  test(`never approves: ${prompt}`, async () => {
    const { approved, cancelled } = fake.log;
    const view = await runToEnd(prompt);
    assert.equal(fake.log.cancelled, cancelled + 1, "the run must really be cancelled on fal");
    assert.equal(view.state, "blocked");
    assert.equal(fake.log.approved, approved);
  });
}

for (const [prompt, state] of [["run fails", "failed"], ["image fails", "failed"], ["stops early", "incomplete"], ["ask me", "question"], ["just text", "completed"]]) {
  test(`${prompt} -> ${state}`, async () => assert.equal((await runToEnd(prompt)).state, state));
}

test("the same key never creates the work twice", async () => {
  const created = fake.log.created;
  const body = { prompt: "a mug", key: "same-key" };
  const [a, b] = [await api("/api/messages", body), await api("/api/messages", body)];
  assert.equal(a.data.id, b.data.id);
  assert.equal(fake.log.created, created + 1);
});

test("a follow-up stays in the same conversation", async () => {
  const first = await runToEnd("a mug");
  const second = await runToEnd("make it red", { conversationId: first.conversationId });
  assert.equal(second.conversationId, first.conversationId);
});

test("cancel works", async () => {
  const { data } = await api("/api/messages", { prompt: "a mug", key: "cancel-key" });
  assert.equal((await api(`/api/responses/${data.id}/cancel`, {})).data.state, "cancelled");
});

test("errors are readable and never include raw details", async () => {
  const send = (prompt) => api("/api/messages", { prompt, key: `key-${++n}` });
  assert.equal((await send("bad key")).data.code, "setup");
  assert.equal((await send("no credit")).data.code, "credit");
  assert.equal((await send(" ")).status, 400);
  assert.equal((await api("/api/messages", "{oops")).status, 400);
  assert.equal((await api("/api/responses/resp_missing")).data.code, "gone");
});

test("too many wrong passwords are blocked", async () => {
  const guess = () => api("/api/login", { id: "shop", password: "guess" });
  for (let i = 0; i < 10; i++) await guess();
  assert.equal((await guess()).status, 429);
});

test("on Render, one visitor's wrong passwords do not lock out another", async () => {
  const login = (address, password) => fetch(base() + "/api/login", {
    method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": address }, body: JSON.stringify({ id: "shop", password }),
  }).then((res) => res.status);
  assert.equal(await login("203.0.113.9", "right-password"), 429); // not on Render: the header is ignored
  process.env.RENDER = "true";
  try {
    for (let i = 0; i < 10; i++) await login("203.0.113.1", "guess");
    assert.equal(await login("203.0.113.1", "right-password"), 429);
    assert.equal(await login("203.0.113.2", "right-password"), 200);
  } finally { delete process.env.RENDER; }
});

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
async function sendPhoto(bytes, as = cookie, type = "image/jpeg") {
  const res = await fetch(base() + "/api/photos", { method: "POST", headers: { Cookie: as, "Content-Type": type }, body: bytes });
  return { status: res.status, data: await res.json() };
}

test("a photo is uploaded once, then only its link is sent", async () => {
  const photo = (await sendPhoto(JPEG)).data;
  assert.equal(fake.log.photos.length, 1);
  assert.equal(fake.log.photos[0].options.lifecycle.expiresIn, "7d");
  const first = await runToEnd("put this on marble", { photo });
  assert.equal(first.images[0].model, "google/nano-banana-2.1/edit");
  assert.deepEqual(fake.log.requests.at(-1).input[0].content[1], { type: "input_image", image_url: photo.url });
  await runToEnd("now make it darker", { conversationId: first.conversationId });
  assert.equal(fake.log.requests.at(-1).input, "now make it darker");
  assert.equal(fake.log.photos.length, 1);
});

test("bad photos and other people's links are refused", async () => {
  const before = fake.log.photos.length;
  assert.equal((await sendPhoto(JPEG, "")).status, 401);
  assert.equal((await sendPhoto(Buffer.from("not a photo"))).status, 400);
  assert.equal((await sendPhoto(JPEG, cookie, "text/plain")).status, 400);
  assert.equal((await sendPhoto(Buffer.alloc(9 * 1024 * 1024, 0xff))).status, 413);
  assert.equal(fake.log.photos.length, before);
  const { url } = (await sendPhoto(JPEG)).data;
  for (const photo of [{ url }, { url, signature: "x" }, { url: "https://evil.example/a.jpg", signature: "x" }, "x"]) {
    assert.equal((await api("/api/messages", { prompt: "a mug", key: "photo-key", photo })).status, 400);
  }
});

test("a 4K request is told the budget, so it is made at 2K instead of blocked", async () => {
  assert.equal((await runToEnd("a 4K photo of a mug")).state, "completed");
  assert.match(fake.log.requests.at(-1).input, /budget is \$0\.10 per image/);
  await runToEnd("a mug");
  assert.equal(fake.log.requests.at(-1).input, "a mug");
});

test("changes and complicated scenes use Nano Banana", async () => {
  const nano = "google/nano-banana-2.1";
  for (const prompt of ["three candles on a shelf", "a mug next to a teapot", "a collage of my soaps", "a woman wearing gold earrings", "soap ".repeat(41)]) {
    assert.equal(pickModel(prompt), nano, prompt);
  }
  const first = await runToEnd("a mug");
  assert.equal(first.images[0].model, "fal-ai/flux/schnell");
  await runToEnd("make it red", { conversationId: first.conversationId });
  assert.equal(fake.log.requests.at(-1).fal.generation_settings_overrides.preferredModels["text-to-image"], nano);
});

test("words in the image use Nano Banana, plain photos use the cheap model", () => {
  const words = ["A mango smoothie weekend poster: second glass half price", "A calm poster for 20% off hair spa this month", "A “New arrivals” poster for my clothing shop", 'a cake with "Happy Birthday" on it', "Diwali sale banner"];
  const photos = ["Gold earrings on cream silk in soft daylight", "a blue ceramic mug on a plain white background", "A handmade soap bar on a marble counter", "a wooden table in a context of autumn"];
  for (const prompt of words) assert.equal(pickModel(prompt), "google/nano-banana-2.1", prompt);
  for (const prompt of photos) assert.equal(pickModel(prompt), "fal-ai/flux/schnell", prompt);
});
