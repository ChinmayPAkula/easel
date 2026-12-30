# Easel: context for Claude

This repo is public. Never write the login, `FAL_KEY` or anything else from `.env.local` into a tracked file.

## What this is
A chat app for small business owners who sell physical products. They describe a poster or product photo, or add a photo, then ask for changes. Built on the fal Agent SDK as a project that reviewers will log in to and try.

- Live: https://easel-e3vu.onrender.com (one shared login, sent to reviewers privately)
- Repo: https://github.com/ChinmayPAkula/easel, branch `main`

Read `README.md` for how it works and the file list, `DECISIONS.md` for why things are the way they are, and `V2.md` for what comes later.

## Working with Chinmayy
- Does not know frontend well: explain in plain words, with exact steps and clicks.
- Must be able to explain the code to reviewers, so keep it small and simple.
- Usually does the commits and pushes. Ask before committing or pushing. A commit is not on GitHub until it is pushed.
- Record real choices in `DECISIONS.md`, and say when Claude picked the details.

## Commands
- `npm run fake`: free, simulated fal on http://localhost:3001 (`demo` / `demo`). Use this for all UI work.
- `npm test`: free, simulated fal.
- `npm start`: real fal on http://localhost:3000. **Images cost real credit, so ask first.**

## Rules for the code
- Express server plus plain HTML, CSS and JavaScript modules. No framework or build step.
- All page wording is in `public/copy.js`. Server error wording is in `src/errors.js`.
- Show user and agent text with `textContent`, never `innerHTML`.
- The browser never calls fal's API or sees the key.
- The server approves a run only if the model is on the list and the price is readable and within the limit (`src/agent.js`, `src/runs.js`). Do not loosen this without asking.
- Retries reuse the same key, so nothing is paid for twice. "Try again" is new work with a new key.
- Phone styles are at the end of `public/style.css`. Check 320px, 390px, sideways and desktop after UI changes. Tap targets are at least 44px.
- Chats live in the browser's localStorage only, and logging out deletes them. This is deliberate, because everyone shares one login.

## Deployment (Render)
- Build `npm ci`, start `node src/server.js`. Not `npm start`, which needs `.env.local`.
- Environment variables: `FAL_KEY`, `LOGIN_ID`, `LOGIN_PASSWORD`. Do not set `PORT`.
- Render sets `RENDER`, which makes the server accept outside connections and read the visitor's address from Cloudflare's header.
- Free plan: it sleeps when idle, so the plan is for UptimeRobot to open `/login.html` every 5 minutes.
- Changing `LOGIN_PASSWORD` logs everyone out.

## Status on 30 Dec 2026 (update this when it changes)
- Version 1 is deployed, including camera mode and saved chats.
- The live site showed the "out of credit / limit" message. More fal credit has been requested, to record the demo video.
- The fal key is due to expire on 31 Dec 2026.
- The latest fixes (clearer error titles, login lockout, photo upload reasons) are pushed and live, commit `4bb0890`.
- A home page for logged-out visitors (`public/home.html`) was added on 31 Dec. Not committed or pushed yet.

Not yet proven:
- Uploading a photo with the real fal key.
- The camera, keyboard and Download on a real phone.
- The login lockout fix on the live site.

Known issue: using the same chat in two tabs at once can overwrite messages.
