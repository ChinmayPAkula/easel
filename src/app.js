import express from "express";
import { fileURLToPath } from "node:url";
import { startRun, checkRun, cancelRun } from "./runs.js";
import { createAuth } from "./auth.js";
import { savePhoto, MAX_PHOTO_MB } from "./photos.js";
import { toProblem, logError } from "./errors.js";

const PUBLIC = fileURLToPath(new URL("../public", import.meta.url));
const ID = /^[A-Za-z0-9_-]{4,100}$/;
const DAILY_LIMIT = 100; // messages per day for the whole app, reset on restart

// getFal is passed in so tests can use a fake fal that costs nothing.
export function createApp(getFal, login) {
  const app = express();
  const auth = createAuth(login);
  app.set("trust proxy", 1); // the host's proxy tells us the real address and whether it is https
  const today = { date: "", messages: 0, photos: 0 };

  // Counts one more use today. Returns false when the day's limit is used up.
  function countToday(what) {
    const date = new Date().toISOString().slice(0, 10);
    if (today.date !== date) Object.assign(today, { date, messages: 0, photos: 0 });
    return ++today[what] <= DAILY_LIMIT;
  }

  // Browsers must ask for changes each time, so an update never mixes old and new files.
  app.use((req, res, next) => { res.set("Cache-Control", "no-cache"); next(); });
  app.get(["/", "/index.html"], (req, res, next) => {
    res.set("Cache-Control", "no-store"); // so Back after logging out does not show the chat
    auth.isLoggedIn(req) ? next() : res.sendFile("home.html", { root: PUBLIC, cacheControl: false });
  });
  app.use(express.static(PUBLIC, { cacheControl: false }));
  app.use("/api", express.json({ limit: "20kb" }));
  app.post("/api/login", auth.logIn);
  app.post("/api/logout", auth.logOut);
  app.use("/api", auth.requireLogin); // every route below needs a login

  app.post("/api/photos", express.raw({ type: "image/jpeg", limit: `${MAX_PHOTO_MB}mb` }), async (req, res) => {
    if (!countToday("photos")) {
      return res.status(429).json({ code: "limit", error: "Today's photo limit has been reached. Try again tomorrow." });
    }
    const url = await savePhoto(getFal().storage, req.body);
    if (!url) return res.status(400).json({ code: "rejected", error: "That file is not a photo we can use." });
    res.status(201).json({ url, signature: auth.signPhoto(url) });
  });

  app.post("/api/messages", async (req, res) => {
    const { prompt, conversationId, key, photo } = req.body ?? {};
    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 2000) {
      return res.status(400).json({ code: "rejected", error: "Describe your image in 1 to 2,000 characters." });
    }
    if (!ID.test(key ?? "") || (conversationId && !ID.test(conversationId)) || (photo && !auth.isOurPhoto(photo))) {
      return res.status(400).json({ code: "rejected", error: "That request was not valid. Refresh and try again." });
    }
    if (!countToday("messages")) {
      return res.status(429).json({ code: "limit", error: "Today's image limit has been reached. Try again tomorrow." });
    }
    const work = { prompt: prompt.trim(), conversationId, key, photoUrl: photo?.url };
    res.status(202).json(await startRun(getFal().agent, work));
  });

  app.param("id", (req, res, next, id) =>
    ID.test(id) ? next() : res.status(404).json({ code: "gone", error: "That request was not found." }));
  app.get("/api/responses/:id", async (req, res) => res.json(await checkRun(getFal().agent, req.params.id)));
  app.post("/api/responses/:id/cancel", async (req, res) => res.json(await cancelRun(getFal().agent, req.params.id)));

  // Express 5 sends errors from async routes here, so nothing leaks a stack trace.
  app.use((error, req, res, next) => {
    if (error.type === "entity.too.large") {
      return res.status(413).json({ code: "rejected", error: "That is too large to send." });
    }
    if (error.type?.startsWith("entity.")) {
      return res.status(400).json({ code: "rejected", error: "The request could not be read." });
    }
    logError(error);
    const problem = toProblem(error);
    res.status(problem.status).json(problem.body);
  });
  return app;
}
