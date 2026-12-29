import { APPROVED_MODELS, MAX_IMAGE_RUNS, MAX_RUN_USD, buildRequest } from "./agent.js";
import { isAgentTerminal } from "@fal-ai/client";
import { toView, hasOtherModel } from "./view.js";

const QUICK = { timeoutMs: 20000 };

// Returns as soon as fal accepts the work. The same key never creates the work twice.
export async function startRun(agent, { prompt, conversationId, key, photoUrl }) {
  const request = buildRequest(prompt, conversationId, photoUrl);
  return toView(await agent.responses.create(request, { ...QUICK, idempotencyKey: key }));
}

// Called on every poll. If fal is waiting to spend money, decide here.
export async function checkRun(agent, id) {
  let response = await agent.responses.retrieve(id, QUICK);
  let estimateUsd;

  // Stop a model we don't allow as soon as fal names it, even before it asks to spend.
  if (!isAgentTerminal(response) && hasOtherModel(response)) {
    return toView(await agent.responses.cancel(id, QUICK), { blocked: true });
  }

  for (const request of response.pending_inputs.filter((p) => p.kind === "approval")) {
    estimateUsd = readPrice(request.prompt);
    if (!mayRun(response, request, estimateUsd)) {
      return toView(await agent.responses.cancel(id, QUICK), { blocked: true });
    }
    response = await approve(agent, id, request.id);
  }
  // fal saved our approval but could not continue: repeat the same approval.
  const stuck = response.fal.pending_submission;
  if (stuck) response = await approve(agent, id, stuck.input_request_id);
  return toView(response, { estimateUsd });
}

export async function cancelRun(agent, id) {
  return toView(await agent.responses.cancel(id, QUICK));
}

function approve(agent, id, requestId) {
  return agent.responses.answer(
    id,
    { input_request_id: requestId, answer: { kind: "approval", decision: "approve" } },
    // Same key every time, so two open tabs cannot approve twice.
    { ...QUICK, idempotencyKey: `approve-${requestId}` },
  );
}

// "Approve generation estimated at $0.003?" -> 0.003, or undefined if there is no price.
function readPrice(text) {
  const price = text?.match(/\$(\d[\d,]*(?:\.\d+)?)/)?.[1];
  return price && Number(price.replaceAll(",", ""));
}

function mayRun(response, request, estimateUsd) {
  if (estimateUsd === undefined) return false; // never approve a cost we cannot read
  // The approval points at an operation, and that operation's name is the model.
  const run = response.output.find((o) => o.type === "fal.operation" && o.id === request.target.item_id);
  const runCount = response.output.filter((o) => o.type === "fal.operation" && o.kind === "generation").length;
  return APPROVED_MODELS.includes(run?.name) && runCount <= MAX_IMAGE_RUNS && estimateUsd <= MAX_RUN_USD;
}
