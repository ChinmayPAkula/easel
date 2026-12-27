// FREE: the real website with a pretend fal. Try prompts like "run fails", "ask me", "wrong model", "bad key".
import { createApp } from "../src/app.js";
import { createFakeAgent } from "../test/fake-agent.js";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="768"><rect width="100%" height="100%" fill="#dbe6df"/><text x="50%" y="50%" text-anchor="middle" font-family="sans-serif" font-size="56" fill="#1f6b4a">Fake image</text></svg>`;
const port = process.env.PORT ?? 3001;
const fake = createFakeAgent({ imageUrl: `data:image/svg+xml,${encodeURIComponent(svg)}`, photoUrl: (n) => `/fake-photo/${n}` });
const app = createApp(() => fake, { id: "demo", password: "demo" });
// Stands in for fal's storage, so sent photos show up in the chat.
app.get("/fake-photo/:n", async (req, res) => {
  const photo = fake.log.photos[req.params.n - 1];
  photo ? res.type("jpeg").send(Buffer.from(await photo.file.arrayBuffer())) : res.sendStatus(404);
});
app.listen(port, "127.0.0.1", () => console.log(`FREE fake mode on http://localhost:${port} (login: demo / demo)`));
