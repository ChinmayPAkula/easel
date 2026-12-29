import { createFalClient } from "@fal-ai/client";

const PHOTO_MODEL = "fal-ai/flux/schnell"; // about $0.003, for simple new photos
const TEXT_MODEL = "google/nano-banana-2.1"; // about $0.067, for words or complicated scenes
const EDIT_MODEL = "google/nano-banana-2.1/edit"; // about $0.05 to $0.07, for changing an image

// The only models our server will approve. Our key also has flux/dev and GPT Image 2, which we do not use.
export const APPROVED_MODELS = [PHOTO_MODEL, TEXT_MODEL, EDIT_MODEL];

// Signs that the image needs readable words: a kind of design, an offer, or quoted text.
const NEEDS_WORDS = /\b(posters?|banners?|flyers?|leaflets?|menus?|signs?|signboards?|invitations?|logos?|labels?|text|words?|headlines?|captions?|titles?|slogans?|offers?|sale|discount|price|saying|says)\b|\d\s*%|[$₹€£]\s*\d|["“][^"”]+["”]/i;
// Signs of a scene the cheap model gets wrong: exact counts, positions, or several pictures in one.
const COMPLICATED = /\b([2-9]|[1-9]\d|two|three|four|five|six|seven|eight|nine|ten|dozen)\s+(?!(k|d|am|pm|percent)\b)[a-z]+|\b(left|right) (of|side)\b|\bon the (left|right)\b|\b(next to|beside|between|behind|in front of|surrounded by|holding|wearing)\b|\b(collages?|grids?|infographics?|diagrams?|charts?|maps?|storyboards?|comparisons?|side[- ]by[- ]side|before[- ]and[- ]after|step[- ]by[- ]step)\b/i;
const LONG_PROMPT_WORDS = 40;

// The cheap model is only for a simple new photo. A follow-up or an uploaded photo is a change.
export function pickModel(prompt, { isChange = false } = {}) {
  const isLong = prompt.trim().split(/\s+/).length > LONG_PROMPT_WORDS;
  return isChange || isLong || NEEDS_WORDS.test(prompt) || COMPLICATED.test(prompt) ? TEXT_MODEL : PHOTO_MODEL;
}
export const MAX_IMAGE_RUNS = 3; // per message
export const MAX_RUN_USD = 0.1; // per image run: allows 2K posters, blocks 4K

// 4K costs about $0.14. Saying the budget makes the agent choose 2K instead of being blocked.
// Only added when needed, because it also makes the agent raise small images to 2K.
const VERY_LARGE = /\b([4-9]|1\d)\s?k\b|\b(uhd|ultra[- ]?hd|(high(est)?|full|max(imum)?)[- ]res(olution)?)\b/i;
const withBudget = (prompt) => VERY_LARGE.test(prompt)
  ? `${prompt}\n\nMy budget is $${MAX_RUN_USD.toFixed(2)} per image, so please make it 2K at most.`
  : prompt;

// The fal client: .agent does the creative work, .storage holds uploaded photos.
export function getFal() {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error("FAL_KEY is missing. Add FAL_KEY=your-key to .env.local.");
  return createFalClient({ credentials: key });
}

export const getAgent = () => getFal().agent;

export function buildRequest(prompt, conversationId, photoUrl) {
  const text = withBudget(prompt);
  return {
    // The photo itself is already on fal, so the agent only gets its link.
    input: photoUrl
      ? [{ role: "user", content: [{ type: "input_text", text }, { type: "input_image", image_url: photoUrl }] }]
      : text,
    ...(conversationId ? { conversation: conversationId } : {}),
    fal: {
      generation_settings_overrides: {
        preferredModels: { "text-to-image": pickModel(prompt, { isChange: Boolean(conversationId || photoUrl) }) },
        reviewBeforeGenerating: true, // fal pauses before each paid run
      },
    },
  };
}

export function hideKey(text) {
  const key = process.env.FAL_KEY;
  return key ? String(text).replaceAll(key, "[hidden]") : String(text);
}
