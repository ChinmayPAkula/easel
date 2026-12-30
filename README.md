# Easel

A chat app for small business owners who sell physical products. Describe a poster or product photo, or upload a photo from your phone, then ask for changes until it is right.

**Live app:** https://easel-e3vu.onrender.com (you need the shared login)

Built on the [fal Agent SDK](https://fal.ai/docs/documentation/agent/sdk).

## Version 1: what is live now

- **Home page:** shows who Easel is for and what it makes, before logging in.
- **Text to image:** type a request, or click an example, and get a product photo or poster.
- **Photo upload:** add one photo and say what to change.
- **Camera mode:** take the product photo inside the app, with a guide frame and a retake button.
- **Follow-up changes:** "make the background darker" edits the last image.
- **Saved chats:** go back to earlier images and carry on. Work in one chat continues while you open another.
- **Live progress:** shows what fal is really doing, with a Stop button.
- **Recovery:** refresh, lose connection or get logged out, and the same request carries on without paying twice.
- **Clear failures:** every error says what happened, and offers a next step when there is one.
- **Cost control:** the server checks the model and price before each image is made.
- **Phone and computer layouts:** the same app adapts to small, sideways and large screens.
- **Login:** one shared login, so strangers cannot spend the credit.

## Version 2: what comes next, in order

1. **One-click sizes (Post, Story, Listing):** each place an owner posts needs a different shape.
2. **Mobile extras:** share to WhatsApp or Instagram, because that is where owners post.
3. **Answer the agent's questions with buttons:** today the question is shown, but the user has to edit and resend the request.
4. **Saved skills:** repeat the same look across every product.
5. **Several photos at once:** handle a whole product range faster. Version 1 takes one photo per message.
6. **Own accounts with a spending limit each:** private chats that follow you to any device, and no one can use up everyone's credit.
7. **Streaming replies:** updates appear slightly sooner.
8. **Model choice:** useful to experts, but most owners should not need it.
9. **Video, audio and 3D:** useful for product clips, but the key has no video models.
10. **Faster edits:** they can take up to a minute. Time each step first, then test lower "thinking" and resolution settings.

## Every version 1 feature in detail

### What the user sees

| Feature | How it behaves |
|---|---|
| Home page | Visitors see the use case and an example chat. Logged-in users go straight to their chats |
| Logo | Opens the home page, or a new chat if you are logged in |
| Examples | Four ready-made requests. One click sends it |
| Photo upload | Shows a preview, the upload status, and buttons to remove it or retry |
| Camera | Guide frame, retake button, and "Choose a photo instead" if the camera is blocked |
| Progress | fal's real status in plain words: waiting, starting, making, updating or stopping. No made-up percentages |
| Stop | Cancels the work on fal, not just on the page |
| Image card | The image, the model that made it, the estimated price, Open and Download |
| Saved chats | A side panel with a picture, title and date for each chat. Asks before deleting |
| Accessibility | Keyboard focus rings, labels for screen readers, reduced motion, and tap targets of at least 44px |

### What the server does

| Feature | How it behaves |
|---|---|
| Key stays private | The browser never calls fal's API or sees the key. The key is also removed from error logs |
| Quick start | The server returns the run's ID as soon as fal accepts it, so a refresh can pick it up again |
| Approval before spending | fal pauses before each image, and the server decides whether it may run |
| Model list | Only three models are approved. Any other is cancelled |
| Price limit | At most $0.10 per image. No readable price means no image |
| Model choice | A cheap model for simple new photos, a stronger one for words, complicated scenes and edits |
| 4K requests | The agent is told the budget, so it makes 2K instead |
| Usage limits | 3 images per message, plus 100 messages and 100 photo uploads a day for the whole app |
| No double payment | Each request and each approval has its own key, so repeating it does not create it twice |
| Fresh files | Browsers check for new files every time, so an update never mixes old and new versions |

### How failures are handled

| What goes wrong | What happens |
|---|---|
| The page is refreshed or closed | The request is saved first, so it carries on when the page is opened again |
| The connection drops | Retries by itself, then offers **Reconnect** with the same request key, so it is not paid for twice |
| The image fails | Says so and offers **Try again**, which is new work with a new key |
| fal says "completed" but the image failed | Shown as a failure, not a success |
| Only some images are made | Keeps the finished ones and says some are missing |
| The result may be incomplete | Asks the user to check it before posting |
| The model or price is not allowed | Cancels the run and offers **Edit my request** |
| The agent asks a question | Shows it and offers **Add it to my request** |
| The run ends without an image or a reply | Says so and offers **Edit my request** |
| The user stops it | Confirms it and offers **Start again** |
| fal saves an approval but cannot continue | The server repeats the same approval |
| Out of credit, daily limit, service busy or a key problem | Each has its own plain message |
| A photo is over 20 MB or cannot be read | Says why, before anything is uploaded |
| A photo upload fails | Keeps the photo and offers **Retry** |
| The camera is blocked or missing | Explains it and offers **Choose a photo instead** |
| The login expires | Goes to the login page. The chat is still there afterwards |
| An image link expires | A message replaces the broken picture |
| The browser's storage is full | Removes the oldest chats to make room |

### Security and privacy

- Every route that uses fal needs a login, and the server will not start without one set.
- Ten wrong passwords block that address for up to 15 minutes.
- The login cookie is signed, cannot be read by page scripts, and lasts 7 days.
- The server only accepts photo links that it issued itself.
- Text from users and the agent is shown as plain text, so it cannot run code in the page.
- Photos are redrawn in the browser first, which removes hidden data such as GPS location.
- Uploaded photos are set to delete from fal after 7 days, and our server keeps no copy.
- Chats stay in the user's browser. Logging out deletes them, because everyone shares one login.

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
- An image takes from about 20 seconds to a minute.
- Using the same chat in two tabs at once can overwrite messages.
