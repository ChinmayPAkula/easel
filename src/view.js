import { isAgentTerminal } from "@fal-ai/client";
import { APPROVED_MODELS, hideKey } from "./agent.js";

// Turns fal's full response into the small object the browser needs.
export function toView(response, { blocked = false, estimateUsd } = {}) {
  const images = response.artifacts
    .filter((a) => a.media_type === "image")
    .flatMap((a) => (a.files ?? []).map((f) => ({ url: f.url, model: a.metadata?.model ?? null })));
  const runs = response.output.filter((o) => o.type === "fal.operation" && o.kind === "generation");
  const failedRun = runs.find((r) => r.status === "failed");
  // Only say "blocked" once the run has been cancelled or has ended, never while fal is still open.
  const refused = blocked || (isAgentTerminal(response) && images.length === 0 && hasOtherModel(response));
  const question = response.pending_inputs.find((p) => p.kind === "clarification");

  return {
    id: response.id,
    conversationId: response.fal.conversation_id,
    state: getState(response, { refused, question, failedRun, images }),
    phase: response.fal.phase,
    text: visibleText(response, runs.length > 0),
    question: question ? questionText(question) : null,
    images,
    imageFailed: Boolean(failedRun),
    reason: hideKey(response.error?.message ?? failedRun?.error?.message ?? "") || null,
    ...(estimateUsd ? { estimateUsd } : {}),
  };
}

export function hasOtherModel(response) {
  return response.output.some(
    (o) => o.type === "fal.operation" && o.kind === "generation" && !APPROVED_MODELS.includes(o.name),
  );
}

function getState(response, { refused, question, failedRun, images }) {
  if (refused) return "blocked";
  if (question) return "question";
  if (response.status === "completed") {
    // fal can say "completed" even though the image itself failed.
    return failedRun && images.length === 0 ? "failed" : "completed";
  }
  if (["failed", "incomplete", "cancelled"].includes(response.status)) return response.status;
  return "working";
}

// Text written before the image says "waiting for your approval", which our server handles.
function visibleText(response, hasRuns) {
  const lastImage = response.output.findLastIndex((o) => o.type === "fal.artifact");
  if (hasRuns && lastImage === -1) return "";
  return response.output
    .slice(lastImage + 1)
    .filter((o) => o.type === "message")
    .flatMap((o) => o.content.map((c) => c.text ?? c.fallback_text ?? ""))
    .join("\n\n")
    .trim();
}

function questionText(request) {
  const lines = request.questions.map((q) => {
    const options = q.options.map((o) => o.label).join(", ");
    return options ? `${q.text} (${options})` : q.text;
  });
  return lines.join("\n") || request.prompt;
}
