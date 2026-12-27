// PAID: makes one real image on flux/schnell, using the same code as the website.
import { randomUUID } from "node:crypto";
import { getAgent } from "../src/agent.js";
import { startRun, checkRun } from "../src/runs.js";
import { logError } from "../src/errors.js";

try {
  const agent = getAgent();
  let view = await startRun(agent, { prompt: "A blue ceramic mug on a plain white background.", key: randomUUID() });
  for (let i = 0; view.state === "working" && i < 60; i++) {
    await new Promise((done) => setTimeout(done, 1500));
    view = await checkRun(agent, view.id);
  }
  console.log(JSON.stringify(view, null, 2));
} catch (error) {
  logError(error);
  process.exitCode = 1;
}
