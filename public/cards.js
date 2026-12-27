import { PROGRESS, STATES, PROBLEMS, MODEL_NAMES, EXPIRED } from "./copy.js";

// textContent only, never innerHTML, so replies cannot inject code into the page.
export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function button(label, className, onClick) {
  const node = el("button", className, label);
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", `#icon-${name}`);
  svg.append(use);
  return svg;
}

// The work may still exist on fal, so go back to it instead of paying for a new one.
export const canReconnect = ({ id, problem }) =>
  Boolean(problem) && (problem.code === "uncertain" || Boolean(id && problem.code !== "gone"));

export function renderTurn(turn, act) {
  const node = el("article", "turn");
  const message = el("div", "mine");
  if (turn.photo) {
    const sent = el("img");
    sent.src = turn.photo.url;
    sent.alt = "The photo you sent";
    sent.addEventListener("error", () => sent.remove()); // fal deletes photos after 7 days
    message.append(sent);
  }
  message.append(turn.prompt);
  node.append(message);
  const { view, problem } = turn;
  if (view?.text) node.append(el("p", "reply", view.text));
  for (const image of view?.images ?? []) node.append(imageCard(image, turn.estimateUsd));

  if (problem) {
    const next = canReconnect(turn) ? { action: "reconnect", label: "Reconnect" } : { action: "again", label: "Try again" };
    node.append(notice({ ...(PROBLEMS[problem.code] ?? PROBLEMS.uncertain), ...next, text: problem.message }, turn, act));
  } else if (!view || view.state === "working") {
    node.append(workingCard(turn, act));
  } else if (view.state !== "completed") {
    const state = STATES[view.state];
    node.append(notice({ ...state, text: view.question ?? view.reason ?? state.text }, turn, act));
  } else if (!view.images.length && !view.text) {
    node.append(notice(STATES.empty, turn, act));
  } else if (view.imageFailed) {
    node.append(notice(STATES.partial, turn, act));
  }
  return node;
}

function workingCard(turn, act) {
  let phase = turn.view?.phase ?? "sending";
  if (phase === "waiting_for_input") phase = "approving"; // our server is about to answer fal
  if (phase === "running" && (turn.conversationId || turn.photo)) phase = "updating";
  const [title, detail] = PROGRESS[phase] ?? PROGRESS.running;

  const card = el("div", "working");
  card.setAttribute("role", "status");
  const spinner = el("span", "spinner");
  spinner.setAttribute("aria-hidden", "true");
  const words = el("p", "", title);
  words.append(el("small", "", detail));
  card.append(spinner, words);
  if (turn.id && phase !== "cancelling") card.append(button("Stop", "secondary", () => act("stop", turn)));
  return card;
}

function notice({ tone, title, text, action, label, quiet }, turn, act) {
  const card = el("div", `notice ${tone}`);
  const words = el("p");
  words.append(el("strong", "", title), el("span", "", text));
  const row = el("div", "notice-words");
  row.append(icon(tone), words);
  card.append(row);
  if (action) card.append(button(label, quiet ? "secondary" : "primary", () => act(action, turn)));
  return card;
}

function imageCard({ url, model }, estimateUsd) {
  const card = el("figure", "image");
  const img = el("img");
  img.src = url;
  img.alt = "Your image";
  img.addEventListener("error", () => card.replaceWith(el("p", "expired", EXPIRED)));

  const details = el("p", "", MODEL_NAMES[model] ?? model ?? "");
  if (estimateUsd) details.append(el("span", "", `about $${estimateUsd.toFixed(3)}`));
  const open = el("a", "secondary", "Open");
  Object.assign(open, { href: url, target: "_blank", rel: "noopener" });
  const actions = el("div", "image-actions");
  actions.append(open, button("Download", "primary", () => download(url)));
  const caption = el("figcaption");
  caption.append(details, actions);
  card.append(img, caption);
  return card;
}

// Browsers ignore "download" on links to another site, so fetch the file first.
async function download(url) {
  try {
    const blob = await (await fetch(url)).blob();
    const link = el("a");
    link.href = URL.createObjectURL(blob);
    link.download = `easel-image.${blob.type.split("/")[1]?.split("+")[0] ?? "jpg"}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  } catch {
    window.open(url, "_blank", "noopener");
  }
}
