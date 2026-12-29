// Pretends to be fal: same shapes, no network, no cost. The prompt picks the outcome.
export function createFakeAgent({ imageUrl = "https://example.com/a.png", photoUrl = (n) => `https://example.com/photo-${n}.jpg` } = {}) {
  const runs = new Map();
  const byKey = new Map();
  const log = { created: 0, approved: 0, cancelled: 0, requests: [], photos: [] };
  const has = (run, word) => run.prompt.toLowerCase().includes(word);

  function snapshot(run) {
    const model = has(run, "wrong model") ? "google/nano-banana-3" : has(run, "edit") || run.photo ? "google/nano-banana-2.1/edit" : run.preferred;
    const op = { id: `op${run.id}`, type: "fal.operation", kind: "generation", name: model, status: "queued", artifact_ids: [], error: null };
    const say = (text) => ({ id: "m", type: "message", content: [{ type: "output_text", text }] });
    const waitText = say("Your image is waiting for your approval on the card above.");
    let [status, phase, output, pending, error] = ["in_progress", "running", [], [], null];
    const finish = (s, items, e = null) => { [status, phase, output, error] = [s, "finished", items, e]; };
    const image = { id: "a", type: "fal.artifact", media_type: "image", metadata: { model }, files: [{ url: imageUrl }] };

    if (run.cancelled) finish("cancelled", run.step > 1 ? [{ ...op, status: "cancelled" }] : []);
    else if (run.step === 0) [status, phase] = ["queued", "queued"];
    else if (run.step === 1) output = has(run, "ask me") || has(run, "just text") ? [] : [op]; // real fal names the model before it asks
    else if (has(run, "ask me")) {
      phase = "waiting_for_input";
      pending = [{ id: "q1", type: "fal.input_request", kind: "clarification", prompt: "Which colour?", questions: [{ text: "Which colour is it?", options: [{ label: "Red" }, { label: "Blue" }] }] }];
    } else if (has(run, "just text")) finish("completed", [say("Hello! Tell me about your product.")]);
    else if (!run.approved) {
      phase = "waiting_for_input";
      const price = has(run, "expensive") || (has(run, "4k") && !has(run, "2k at most")) ? "$0.134" : has(run, "edit") ? "$0.049" : "$0.003";
      pending = [{ id: `ask${run.id}`, type: "fal.input_request", kind: "approval", prompt: has(run, "no estimate") ? "Approve generation?" : `Approve generation estimated at ${price}?`, target: { item_id: has(run, "no name") ? "other" : op.id } }];
      output = [op, waitText, ...pending];
    } else if (run.step < 5) output = [{ ...op, status: "in_progress" }, waitText];
    else if (has(run, "run fails")) finish("failed", [op], { code: "x", message: "The model stopped unexpectedly." });
    else if (has(run, "stops early")) finish("incomplete", [{ ...op, status: "completed" }, waitText, image]);
    else if (has(run, "image fails")) finish("completed", [{ ...op, status: "failed", error: { code: "x", message: "The image could not be generated." } }, waitText]);
    else finish("completed", [{ ...op, status: "completed" }, waitText, image]);
    return {
      id: run.id, status, output, error, pending_inputs: pending,
      artifacts: output.filter((o) => o.type === "fal.artifact"),
      fal: { conversation_id: run.conversation, phase },
    };
  }

  const responses = {
    async create(request, { idempotencyKey }) {
      log.requests.push(request);
      const [text, image] = typeof request.input === "string" ? [{ text: request.input }] : request.input[0].content;
      if (text.text.includes("bad key")) throw Object.assign(new Error("API key authentication failed"), { status: 401 });
      if (text.text.includes("no credit")) throw Object.assign(new Error("Exhausted balance"), { status: 403 });
      if (!byKey.has(idempotencyKey)) {
        log.created++;
        const id = `resp_${log.created}`;
        byKey.set(idempotencyKey, id);
        runs.set(id, { id, prompt: text.text, photo: image?.image_url, preferred: request.fal.generation_settings_overrides.preferredModels["text-to-image"], step: 0, conversation: request.conversation ?? `conv_${log.created}` });
      }
      return snapshot(runs.get(byKey.get(idempotencyKey)));
    },
    async retrieve(id) {
      const run = runs.get(id);
      if (!run) throw Object.assign(new Error("Not found"), { status: 404 });
      run.step++;
      return snapshot(run);
    },
    async answer(id) {
      log.approved++;
      runs.get(id).approved = true;
      return snapshot(runs.get(id));
    },
    async cancel(id) {
      log.cancelled++;
      runs.get(id).cancelled = true;
      return snapshot(runs.get(id));
    },
  };
  const storage = {
    async upload(file, options) {
      log.photos.push({ file, options });
      return photoUrl(log.photos.length);
    },
  };
  return { agent: { responses }, storage, log };
}
