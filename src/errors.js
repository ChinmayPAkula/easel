import { hideKey } from "./agent.js";

// Each entry: HTTP status we send, and words a shop owner can act on.
const PROBLEMS = {
  setup: [503, "Please try again later. The app's owner needs to check its access key."],
  credit: [503, "The app has run out of image credit. The app's owner needs to top it up."],
  busy: [429, "Wait a moment, then try again."],
  gone: [404, "Send it again to make a new one."],
  conflict: [409, "Another request is still running. Wait a moment, then try again."],
  rejected: [400, "Try describing it another way."],
  uncertain: [504, "Your image may still be on its way."],
};

export function toProblem(error) {
  const [status, message] = PROBLEMS[classify(error)];
  return { status, body: { code: classify(error), error: message } };
}

function classify(error) {
  const text = String(error?.message ?? "");
  const status = error?.status;
  if (text.startsWith("FAL_KEY is missing")) return "setup";
  if (status === 402 || (status === 403 && /balance|credit|locked/i.test(text))) return "credit";
  if (status === 401 || status === 403) return "setup";
  if (status === 429) return "busy";
  if (status === 404 || status === 410) return "gone";
  if (status === 409) return "conflict";
  if (status === 400 || status === 422) return "rejected";
  return "uncertain"; // timeouts, dropped connections and 5xx: fal may have the request
}

// Full detail stays in the server window, without the key.
export function logError(error) {
  console.error(`[fal] ${error?.status ?? "no status"} ${hideKey(error?.message ?? error)}`);
}
