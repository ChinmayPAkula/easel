import { COPY, PHOTO, CHATS } from "./copy.js";
import { setUpPhotos, choosePhoto, takePhoto, clearPhoto, restorePhoto, isPhotoBusy, hasPhoto } from "./photo.js";
import { setUpCamera } from "./camera.js";
import { newChat, loadChats, saveChat, removeChat, removeAllChats, getOpenId, setOpenId } from "./chats.js";
import { el, renderTurn, canReconnect } from "./cards.js";
import { sendMessage, getResponse, cancelResponse, logOut } from "./api.js";

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const shown = new Map(); // turn key -> { json, node }, so unchanged cards are not rebuilt
const isTouch = matchMedia("(hover: none) and (pointer: coarse)").matches; // phones and tablets
const following = new Set(); // turns being checked right now, so none is checked twice
let chats = loadChats(); // every chat with at least one message, newest first
let chat = chats.find((c) => c.id === getOpenId()) ?? newChat(); // the one on screen

// Save first, then draw. A refresh at any moment can pick up from here.
function update(owner = chat) {
  if (chats.includes(owner)) saveChat(owner);
  draw();
}

const isWorking = (turn) => turn && !turn.problem && (!turn.view || turn.view.state === "working");
// While fal waits for an answer or we lost contact, a new message would collide with the old one.
const isOpen = (turn) => isWorking(turn) || turn?.view?.state === "question" || Boolean(turn && canReconnect(turn));

// Older phone browsers cannot grow the text box with CSS alone.
function fitPrompt() {
  if (CSS.supports("field-sizing", "content")) return;
  $("prompt").style.height = "auto";
  $("prompt").style.height = `${$("prompt").scrollHeight}px`;
}

function draw() {
  const empty = chat.turns.length === 0;
  $("welcome").hidden = !empty;
  $("prompt").placeholder = hasPhoto() ? PHOTO.placeholder : empty ? COPY.placeholder : COPY.followUp;
  document.querySelector("#composer [type=submit]").disabled = isOpen(chat.turns.at(-1)) || isPhotoBusy();
  fitPrompt();
  for (const [key, card] of shown) {
    if (!chat.turns.some((t) => t.key === key)) { card.node.remove(); shown.delete(key); }
  }
  for (const turn of chat.turns) {
    const json = JSON.stringify(turn);
    const old = shown.get(turn.key);
    if (old?.json === json) continue;
    const node = renderTurn(turn, act); // replaces the whole card, never appends text
    old ? old.node.replaceWith(node) : $("thread").append(node);
    shown.set(turn.key, { json, node });
  }
}

function send(text, photo) {
  const prompt = text.trim();
  if (!prompt || isOpen(chat.turns.at(-1)) || isPhotoBusy()) return;
  if (photo === undefined) photo = takePhoto(); // null means "deliberately no photo"
  const turn = { key: crypto.randomUUID(), prompt, photo, conversationId: chat.conversationId, id: null, view: null, problem: null };
  chat.turns.push(turn);
  chat.updated = Date.now();
  chats = [chat, ...chats.filter((c) => c !== chat)];
  setOpenId(chat.id);
  $("prompt").value = "";
  if (isTouch) $("prompt").blur(); // closes the keyboard, so the progress can be seen
  update();
  // 0 is the very bottom, because the list scrolls in reverse. It then stays there as cards grow.
  document.querySelector("main").scrollTop = 0;
  follow(turn, chat);
}

// Sends the turn if fal has not accepted it yet, then checks until it is finished.
// Carries on when another chat is opened, so the image is waiting when you come back.
async function follow(turn, owner) {
  if (following.has(turn)) return;
  following.add(turn);
  try { await check(turn, owner); } finally { following.delete(turn); }
}

async function check(turn, owner) {
  let misses = 0;
  const isCurrent = () => chats.includes(owner) && owner.turns.includes(turn);
  while (isCurrent() && isWorking(turn)) {
    try {
      const { prompt, photo, conversationId, key } = turn;
      const view = turn.id ? await getResponse(turn.id) : await sendMessage({ prompt, photo, conversationId, key });
      if (!isCurrent()) return;
      misses = 0;
      turn.id = view.id;
      turn.view = view;
      turn.estimateUsd ??= view.estimateUsd;
      owner.conversationId = view.conversationId;
    } catch (error) {
      if (!isCurrent()) return;
      // Short drops fix themselves. Retrying is safe because the key and body are the same.
      if (error.code !== "uncertain" || ++misses >= 4) turn.problem = { code: error.code, message: error.message };
    }
    update(owner);
    if (isWorking(turn)) await wait(1500);
  }
}

async function act(action, turn) {
  const owner = chat; // another chat may be opened while we wait
  if (action === "again") return send(turn.prompt, turn.photo ?? null); // new work, new key
  if (action === "reconnect") {
    turn.problem = null;
    update(owner);
    return follow(turn, owner);
  }
  // "stop" and "rewrite" both end the work on fal first.
  try {
    if (action === "stop" || turn.view?.state === "question") turn.view = await cancelResponse(turn.id);
  } catch (error) {
    turn.problem = { code: error.code, message: error.message };
  }
  update(owner);
  if (action === "rewrite" && !turn.problem && chat === owner) {
    $("prompt").value = turn.prompt;
    restorePhoto(turn.photo);
    $("prompt").focus();
    if (isWorking(turn)) follow(turn, owner);
  }
}

$("composer").addEventListener("submit", (event) => { event.preventDefault(); send($("prompt").value); });
$("prompt").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); send($("prompt").value); }
});
$("prompt").addEventListener("input", fitPrompt);
// Do not pay for work nobody will see.
async function stopOpenWork(owner) {
  const last = owner.turns.at(-1);
  if (last?.id && isOpen(last)) await cancelResponse(last.id).catch(() => {});
}

function openChat(next) {
  clearPhoto();
  chat = next;
  setOpenId(chat.id);
  draw();
  document.querySelector("main").scrollTop = 0;
  const last = chat.turns.at(-1);
  if (isWorking(last)) follow(last, chat);
}

function deleteChat(old) {
  stopOpenWork(old);
  chats = chats.filter((c) => c !== old);
  removeChat(old);
  if (old === chat) openChat(newChat());
}

function drawChats() {
  // Another tab may have added, changed or deleted chats.
  chats = loadChats().map((saved) => {
    const mine = chats.find((c) => c.id === saved.id);
    return mine && (mine === chat || mine.updated >= saved.updated) ? mine : saved;
  });
  $("chats-note").textContent = chats.length ? CHATS.note : CHATS.empty;
  $("chat-list").replaceChildren(...chats.map((saved) => {
    const title = saved.turns[0].prompt;
    const open = el("button", "chat-open");
    open.type = "button";
    if (saved === chat) open.setAttribute("aria-current", "true");
    const url = saved.turns.flatMap((t) => t.view?.images ?? []).at(-1)?.url;
    const picture = el(url ? "img" : "i");
    if (url) {
      picture.alt = "";
      picture.loading = "lazy";
      picture.addEventListener("error", () => picture.replaceWith(el("i"))); // the link has expired
      picture.src = url;
    }
    const words = el("span");
    const date = new Date(saved.updated).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    words.append(el("strong", "", title), el("small", "", date));
    open.append(picture, words);
    open.addEventListener("click", () => { $("chats").close(); if (saved !== chat) openChat(saved); });
    const remove = el("button", "plain square", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", `Delete chat: ${title}`);
    remove.addEventListener("click", () => {
      if (!confirm(CHATS.remove)) return;
      deleteChat(saved);
      drawChats();
      $("chats-close").focus();
    });
    const row = el("li");
    row.append(open, remove);
    return row;
  }));
}

$("chats-title").textContent = CHATS.title;
$("open-chats").addEventListener("click", () => { drawChats(); $("chats").showModal(); });
$("chats-close").addEventListener("click", () => $("chats").close());
$("chats").addEventListener("click", (event) => { if (event.target === $("chats")) $("chats").close(); }); // outside the panel
// On a phone, focus would open the keyboard over the examples.
function startNewChat() { openChat(newChat()); if (!isTouch) $("prompt").focus(); }
$("new-chat").addEventListener("click", startNewChat);
$("logo").addEventListener("click", (event) => { event.preventDefault(); startNewChat(); });
$("log-out").addEventListener("click", async () => {
  if (chats.length && !confirm(CHATS.logOut)) return;
  try {
    await Promise.all(chats.map(stopOpenWork)); // first, because it needs the login
    await logOut();
    chats = []; // stops the checks above from saving anything again
    removeAllChats(); // the next person on this computer should not see it
    location.replace("/login.html");
  } catch {
    $("log-out").textContent = "Couldn’t log out. Retry";
  }
});

document.querySelector("#welcome h1").textContent = COPY.title;
document.querySelector("#welcome p").textContent = COPY.subtitle;
for (const example of COPY.examples) {
  const card = el("button", "example");
  card.type = "button";
  const stripe = el("i");
  stripe.style.background = example.colour;
  const words = el("span");
  words.append(el("strong", "", example.label), example.text);
  card.append(stripe, words);
  card.addEventListener("click", () => send(example.text));
  $("examples").append(card);
}
setUpPhotos(draw);
setUpCamera({ onPhoto: choosePhoto, onChoose: () => $("photo-file").click() });
draw();
if (location.hash === "#new") { // the logo on the home and login pages leads here
  history.replaceState(null, "", "/"); // so a refresh keeps the chat you are in
  startNewChat();
}
for (const saved of chats) { // reconnect after a refresh
  const last = saved.turns.at(-1);
  if (isWorking(last)) follow(last, saved);
}
