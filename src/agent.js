import { createFalClient } from "@fal-ai/client";

const PHOTO_MODEL = "fal-ai/flux/schnell"; // about $0.003, but garbles words
const TEXT_MODEL = "google/nano-banana-2.1"; // about $0.04, for images with words in them
const EDIT_MODEL = "google/nano-banana-2.1/edit"; // about $0.05, for changing an image

// The only models our server will approve.
export const APPROVED_MODELS = [PHOTO_MODEL, TEXT_MODEL, EDIT_MODEL];

// Signs that the image needs readable words: a kind of design, an offer, or quoted text.
const NEEDS_WORDS = /\b(posters?|banners?|flyers?|leaflets?|menus?|signs?|signboards?|invitations?|logos?|labels?|text|words?|headlines?|captions?|titles?|slogans?|offers?|sale|discount|price|saying|says)\b|\d\s*%|[$₹€£]\s*\d|["“][^"”]+["”]/i;
export const pickModel = (prompt) => (NEEDS_WORDS.test(prompt) ? TEXT_MODEL : PHOTO_MODEL);
export const MAX_IMAGE_RUNS = 3; // per message
export const MAX_RUN_USD = 0.1; // per image run: allows 2K posters, blocks 4K

// The fal client: .agent does the creative work, .storage holds uploaded photos.
export function getFal() {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error("FAL_KEY is missing. Add FAL_KEY=your-key to .env.local.");
  return createFalClient({ credentials: key });
}

export const getAgent = () => getFal().agent;

export function buildRequest(prompt, conversationId, photoUrl) {
  return {
    // The photo itself is already on fal, so the agent only gets its link.
    input: photoUrl
      ? [{ role: "user", content: [{ type: "input_text", text: prompt }, { type: "input_image", image_url: photoUrl }] }]
      : prompt,
    ...(conversationId ? { conversation: conversationId } : {}),
    fal: {
      generation_settings_overrides: {
        preferredModels: { "text-to-image": pickModel(prompt) },
        reviewBeforeGenerating: true, // fal pauses before each paid run
      },
    },
  };
}

export function hideKey(text) {
  const key = process.env.FAL_KEY;
  return key ? String(text).replaceAll(key, "[hidden]") : String(text);
}
