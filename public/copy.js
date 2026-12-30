// All the words on the page. Edit freely, but keep the names on the left.
// The home page, shown to visitors who are not logged in.
export const HOME = {
  logIn: "Log in",
  title: "Turn a phone photo into a picture you’re proud to post",
  subtitle: "Easel is for small business owners who sell physical products. Add a photo, say what you want in plain words, and ask for changes until it is right.",
  start: "Log in to start",
  request: "Put this on a clean cream background",
  answer: "Here it is on a clean cream background.",
  typeHere: "Ask for a change",
  result: "Example illustration",
  usesTitle: "What you can make",
  uses: [
    { title: "Listing photos", colour: "#a8813c", text: "Swap a messy background for a clean one." },
    { title: "Offer posters", colour: "#b4546a", text: "Announce a sale, a new arrival or a weekend special." },
    { title: "New product scenes", colour: "#3d6e8f", text: "No photo yet? Describe the picture you need." },
  ],
};

export const COPY = {
  title: "What shall we make for your business?",
  subtitle: "Describe a poster or product photo, then ask for changes until it is right.",
  placeholder: "Describe your image",
  followUp: "Ask for a change",
  examples: [
    { label: "Café offer", colour: "#e4892b", text: "A mango smoothie weekend poster: second glass half price" },
    { label: "Jewellery photo", colour: "#a8813c", text: "Gold earrings on cream silk in soft daylight" },
    { label: "Salon poster", colour: "#b4546a", text: "A calm poster for 20% off hair spa this month" },
    { label: "Shop window", colour: "#3d6e8f", text: "A “New arrivals” poster for my clothing shop" },
  ],
};

export const PHOTO = {
  placeholder: "What should change?",
  yours: "Your photo",
  uploading: "Uploading your photo…",
  ready: "Ready to send",
  failed: "It didn’t upload",
  type: ["That file can’t be used", "Choose a JPG, PNG or WebP photo."],
  large: ["That photo is too large", "Choose one under 20 MB."],
};

export const CAMERA = {
  name: "Camera photo.jpg",
  starting: "Starting the camera…",
  live: "Keep your product inside the frame",
  taken: "Is it sharp and well lit?",
  failed: "The camera couldn’t start. Allow camera access in your browser settings, or choose a photo instead.",
};

export const CHATS = {
  title: "Your chats",
  note: "Saved on this device. Logging out removes them.",
  empty: "Your chats will appear here once you make something.",
  remove: "Delete this chat? This can’t be undone.",
  logOut: "Log out? Your saved chats will be removed from this device.",
};

export const MODEL_NAMES = {
  "fal-ai/flux/schnell": "FLUX schnell",
  "google/nano-banana-2.1": "Nano Banana 2.1",
  "google/nano-banana-2.1/edit": "Nano Banana 2.1 edit",
};

// While fal is working. "updating" is used for follow-up messages.
export const PROGRESS = {
  sending: ["Sending your request…", "One moment"],
  queued: ["Waiting for a free spot…", "Your request is in line"],
  approving: ["Starting your image…", "Getting things ready"],
  running: ["Making your image…", "Photos take about 20 seconds, posters up to a minute"],
  updating: ["Updating your image…", "Edits take about 30 seconds"],
  cancelling: ["Stopping…", "This takes a moment"],
};

// When it has ended. tone picks the colour and icon: info, warning or error.
export const STATES = {
  failed: { tone: "error", title: "This one didn’t work", text: "The image could not be made.", action: "again", label: "Try again" },
  blocked: { tone: "error", title: "Nothing was made", text: "This needed a tool or a price this app doesn’t allow. Try describing it another way.", action: "rewrite", label: "Edit my request" },
  incomplete: { tone: "warning", title: "This image may be incomplete", text: "Check it before you post it.", action: "again", label: "Try again" },
  partial: { tone: "warning", title: "Not every image was made", text: "The one above is ready to use." },
  empty: { tone: "info", title: "No image this time", text: "Your request finished without making one.", action: "rewrite", label: "Edit my request" },
  cancelled: { tone: "info", title: "You stopped this one", text: "You can start it again when you like.", action: "again", label: "Start again", quiet: true },
  question: { tone: "info", title: "A quick question", text: "", action: "rewrite", label: "Add it to my request" },
};

// Titles for request problems. The line under each one comes from src/errors.js.
export const PROBLEMS = {
  uncertain: { tone: "warning", title: "Connection dropped" },
  setup: { tone: "error", title: "The image service is unavailable" },
  busy: { tone: "error", title: "The image service is busy" },
  credit: { tone: "error", title: "Out of image credit", quiet: true },
  limit: { tone: "error", title: "Daily limit reached", quiet: true },
  gone: { tone: "error", title: "This request has expired" },
  conflict: { tone: "error", title: "This chat is still busy" },
  rejected: { tone: "error", title: "That request wasn’t accepted" },
};

export const EXPIRED = "This image link has expired, so the picture can no longer be shown.";
