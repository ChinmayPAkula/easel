// Free: reads the model list, generates nothing.
import { getAgent } from "../src/agent.js";
import { logError } from "../src/errors.js";

const ALLOWED_ENDPOINTS = [
  "fal-ai/flux/schnell", "fal-ai/flux/dev", "google/nano-banana-2.1", "openai/gpt-image-2",
  "google/nano-banana-2.1/edit", "openai/gpt-image-2/edit",
];

const MAX_PAGES = 20;
try {
  const agent = getAgent();
  const ids = new Set();
  let more = true;
  for (let page = 1; more && page <= MAX_PAGES; page++) {
    const result = await agent.models.list({ page, limit: 100 }, { timeoutMs: 15000 });
    result.items.forEach((m) => ids.add(m.id));
    more = result.pages ? page < result.pages : result.items.length === 100;
  }
  const extra = [...ids].filter((id) => !ALLOWED_ENDPOINTS.includes(id));
  console.log(`Models listed: ${ids.size}${more ? " (stopped early, there are more)" : ""}`);
  for (const id of ALLOWED_ENDPOINTS) console.log(ids.has(id) ? "listed    " : "NOT listed", id);
  console.log(`Outside the six: ${extra.length}`, extra.slice(0, 20));
} catch (error) {
  logError(error);
  process.exitCode = 1;
}
