// Asks for an image with review on, prints the approval request, approves nothing, then cancels.
import { isAgentTerminal } from "@fal-ai/client";
import { getAgent } from "../src/agent.js";
import { logError } from "../src/errors.js";

try {
  const agent = getAgent();
  const response = await agent.run(
    {
      input: "Generate one product photo of a blue ceramic mug on a plain white background.",
      fal: {
        generation_settings_overrides: {
          preferredModels: { "text-to-image": "fal-ai/flux/schnell" },
          reviewBeforeGenerating: true,
        },
      },
    },
    {
      timeoutMs: 60000,
      onAccepted: (r) => console.log("Response ID:", r.id, "conversation:", r.fal.conversation_id),
    },
  );
  console.log(JSON.stringify(response, null, 2));
  if (!isAgentTerminal(response)) {
    const cancelled = await agent.responses.cancel(response.id, { timeoutMs: 15000 });
    console.log("After cancel:", cancelled.status, cancelled.fal.phase);
  }
  const summary = await agent.conversations.generationSummary(response.fal.conversation_id, { timeoutMs: 15000 });
  console.log("Generations:", summary.totalCount, "cost USD:", summary.totalCostNanoUsd / 1e9, summary.models);
} catch (error) {
  logError(error);
  // A local timeout does not stop fal, so cancel the run ourselves.
  if (error.responseId) {
    const r = await getAgent().responses.cancel(error.responseId, { timeoutMs: 15000 }).catch((e) => e);
    console.error("Cancel:", r.status ?? "failed");
  }
  process.exitCode = 1;
}
