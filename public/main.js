import { COPY, PHOTO } from "./copy.js";
import { setUpPhotos, takePhoto, clearPhoto, restorePhoto, isPhotoBusy, hasPhoto } from "./photo.js";
import { el, renderTurn, canReconnect } from "./cards.js";
import { sendMessage, getResponse, cancelResponse, logOut } from "./api.js";

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const shown = new Map(); // turn key -> { json, node }, so unchanged cards are not rebuilt
const isTouch = matchMedia("(hover: none) and (pointer: coarse)").matches; // phones and tablets
let chat = loadChat();

function loadChat() {
  try {
    const saved = JSON.parse(localStorage.getItem("chat"));
    if (Array.isArray(saved?.turns)) return saved;
  } catch { /* unreadable save: start fresh */ }
  return { conversationId: null, turns: [] };
}

// Save first, then draw. A refresh at any moment can pick up from here.
function update() {
  localStorage.setItem("chat", JSON.stringify(chat));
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
  $("prompt").value = "";
  if (isTouch) $("prompt").blur(); // closes the keyboard, so the progress can be seen
  update();
  // 0 is the very bottom, because the list scrolls in reverse. It then stays there as cards grow.
  document.querySelector("main").scrollTop = 0;
  follow(turn);
}

// Sends the turn if fal has not accepted it yet, then checks until it is finished.
async function follow(turn) {
  let misses = 0;
  const isCurrent = () => chat.turns.includes(turn);
  while (isCurrent() && isWorking(turn)) {
    try {
      const { prompt, photo, conversationId, key } = turn;
      const view = turn.id ? await getResponse(turn.id) : await sendMessage({ prompt, photo, conversationId, key });
      if (!isCurrent()) return;
      misses = 0;
      turn.id = view.id;
      turn.view = view;
      turn.estimateUsd ??= view.estimateUsd;
      chat.conversationId = view.conversationId;
    } catch (error) {
      if (!isCurrent()) return;
      // Short drops fix themselves. Retrying is safe because the key and body are the same.
      if (error.code !== "uncertain" || ++misses >= 4) turn.problem = { code: error.code, message: error.message };
    }
    update();
    if (isWorking(turn)) await wait(1500);
  }
}

async function act(action, turn) {
  if (action === "again") return send(turn.prompt, turn.photo ?? null); // new work, new key
  if (action === "reconnect") {
    turn.problem = null;
    update();
    return follow(turn);
  }
  // "stop" and "rewrite" both end the work on fal first.
  try {
    if (action === "stop" || turn.view?.state === "question") turn.view = await cancelResponse(turn.id);
  } catch (error) {
    turn.problem = { code: error.code, message: error.message };
  }
  update();
  if (action === "rewrite" && !turn.problem) {
    $("prompt").value = turn.prompt;
    restorePhoto(turn.photo);
    $("prompt").focus();
    if (isWorking(turn)) follow(turn);
  }
}

$("composer").addEventListener("submit", (event) => { event.preventDefault(); send($("prompt").value); });
$("prompt").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); send($("prompt").value); }
});
$("prompt").addEventListener("input", fitPrompt);
// Do not pay for work nobody will see.
async function stopOpenWork() {
  const last = chat.turns.at(-1);
  if (last?.id && isOpen(last)) await cancelResponse(last.id).catch(() => {});
}

function clearChat() {
  clearPhoto();
  chat = { conversationId: null, turns: [] };
  update();
}

$("new-chat").addEventListener("click", () => { stopOpenWork(); clearChat(); if (!isTouch) $("prompt").focus(); }); // on a phone, focus would open the keyboard over the examples
$("log-out").addEventListener("click", async () => {
  try {
    await stopOpenWork(); // first, because it needs the login
    await logOut();
    clearChat(); // the next person on this computer should not see it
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
draw();
if (isWorking(chat.turns.at(-1))) follow(chat.turns.at(-1)); // reconnect after a refresh
