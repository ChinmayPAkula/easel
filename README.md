# Easel

A chat app for small business owners who sell physical products. Describe a poster or product photo, or upload a photo from your phone, then ask for changes until it is right.

**Live app:** https://easel-e3vu.onrender.com (you need the shared login)

Built on the [fal Agent SDK](https://fal.ai/docs/documentation/agent/sdk).

## Version 1: what is live now

- **Text to image:** type a request, or click an example, and get an image.
- **Photo upload:** add one photo and say what to change.
- **Camera mode:** take the product photo inside the app, with a guide frame and a retake button.
- **Follow-up changes:** "make the background darker" edits the last image.
- **Saved chats:** go back to earlier images and carry on. Work in one chat continues while you open another.
- **Live progress:** shows what fal is really doing, with a Stop button.
- **Recovery:** refresh, lose connection or get logged out, and the same request carries on without paying twice.
- **Clear failures:** every error says what happened and offers a next step.
- **Cost control:** the server checks the model and price before each image is made.
- **Login:** one shared login, so strangers cannot spend the credit.

## Version 2: what comes next, in order

1. **One-click sizes (Post, Story, Listing):** each place an owner posts needs a different shape.
2. **Mobile extras:** share to WhatsApp or Instagram, because that is where owners post.
3. **Answer the agent's questions with buttons:** quicker than editing the request.
4. **Saved skills:** repeat the same look across every product.
5. **Several photos at once:** handle a whole product range faster.
6. **Own accounts with a spending limit each:** private chats, and no one can use up everyone's credit.
7. **Streaming replies:** updates appear slightly sooner.
8. **Model choice:** useful to experts, but most owners should not need it.
9. **Video, audio and 3D:** useful for product clips, but the key has no video models.

## Run it

You need Node.js 22.22 or later.

```bash
npm install
```

Copy `env.example` to `.env.local` and fill it in:

| Name | What it is |
|---|---|
| `FAL_KEY` | A fal API key with the AGENT permission |
| `LOGIN_ID` | The username for the login page |
| `LOGIN_PASSWORD` | At least 10 characters: letters, numbers and dashes |
| `PORT` | Optional. Defaults to 3000 |

```bash
npm start
```

Open http://localhost:3000 and log in. Restart the server after changing `.env.local`.

### Try it without a key, for free

```bash
npm run fake
```

Open http://localhost:3001 and log in with `demo` / `demo`. fal is simulated, so every image is a placeholder. Prompts such as `run fails`, `ask me`, `wrong model` and `no credit` show how failures are handled.

### Put it online (Render)

Create a Web Service from this repo with build command `npm ci` and start command `node src/server.js`. Add `FAL_KEY`, `LOGIN_ID` and `LOGIN_PASSWORD` as environment variables. Do not set `PORT`.

The free plan sleeps after about 15 minutes, so a monitor opens `/login.html` every 5 minutes. That uses no fal credit.

### Tests

```bash
npm test
```

They use a simulated fal, so they need no key and cost nothing.

## How it works

```
browser  ->  our server  ->  fal agent  ->  image model
 public/       src/
```

1. The browser sends the message to our server. It never sees the fal key.
2. The server starts a run with the fal agent and returns its ID straight away.
3. The browser asks for an update every 1.5 seconds.
4. fal pauses before each image. The server approves it only if the model and price are allowed, and cancels it if not.
5. The finished image appears in the chat.

| File | Job |
|---|---|
| `src/runs.js` | Starts, checks, approves and cancels agent runs |
| `src/agent.js` | fal connection, allowed models, price limits |
| `src/app.js` | Routes and daily limits |
| `src/auth.js` | Login and signed links |
| `src/photos.js` | Sends uploaded photos to fal |
| `src/view.js` | Turns fal's response into what the page needs |
| `src/errors.js` | Turns errors into plain words |
| `public/home.html`, `public/home.js` | Home page for visitors who are not logged in |
| `public/main.js` | Chat state, saving and reconnecting |
| `public/cards.js` | Message, image and error cards |
| `public/chats.js` | Saving chats in the browser |
| `public/camera.js` | Taking a photo inside the app |
| `public/photo.js` | Choosing, shrinking and uploading a photo |

### Models and cost

| Used for | Model | fal's estimate |
|---|---|---|
| Simple new photos | `fal-ai/flux/schnell` | about $0.003 |
| Images with words, or complicated scenes | `google/nano-banana-2.1` | about $0.067 |
| Changing an image or photo | `google/nano-banana-2.1/edit` | about $0.049 to $0.069 |

Limits: $0.10 per image (no readable price means no image), 3 images per message, 100 messages a day for the whole app.

## Known limits

- The app picks the model from words in the request ("poster", "20%", "three", "next to"), so an unusual request can get the wrong one.
- fal's image links are public to anyone who has them. Uploaded photos are set to delete after 7 days.
- Chats are saved in one browser, up to 100, and are removed when you log out. They do not follow you to another device.
- The camera needs HTTPS (or localhost) and the user's permission.
- The daily limit resets if the server restarts.
