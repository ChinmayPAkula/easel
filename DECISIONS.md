# Decisions

"My reason" is Chinmayy's own reasoning, lightly tidied. Choices that Claude suggested are marked.

## D1 Target user (26 Dec 2026)
- **Choice:** a small business owner with a phone photo of their product who needs a clean image for a post or listing.
- **My reason:** it is specific without making the build heavy. Anything vaguer would be indecisive; anything more specific would need more work and more debugging time.
- **Rejected:** social media creator, anyone curious.

## D2 Stack (26 Dec 2026)
- **Choice:** one Express server that also serves a plain HTML/JS page.
- **My reason:** I don't know frontend well, so I chose the option with the least to learn and explain. Claude suggested it.
- **Rejected:** Next.js, Vite + Express.
- **Trade-off (explained by Claude):** no build step or React to explain, one process, key stays on the server. Cost: UI updates are written by hand.

## D3 V1 cut line (26 Dec 2026)
- **Choice:** editing (one photo per message) and basic question/approval replies. No history list.
- **My reason:** keep a simple skeleton that anything can be built on, without complicating things.
- **Rejected for V1:** saved list of past chats.

## D5 Time budget (26 Dec 2026)
- **Choice:** 5-6 hours a day.
  - 26 Dec: Phase 1 (1.5h), chat page, progress, image cards, follow-ups (4h)
  - 27 Dec: errors and question replies (2h), login and deploy (1.5h), editing (2h limit)
  - 28 Dec: test and fix (3h), demo video (1h), code walkthrough (1.5h)
  - 29-31 Dec: buffer. Nothing that needs the key, which expires on the 31st (corrected 28 Dec).
- **My reason:** agreed with the plan; 8 hours a day was not realistic.
- **Cut rule:** if editing does not work within 2 hours, it moves to `V2.md`.

# Phase 2 (26 Dec 2026)

Claude picked these so building could continue, except where marked as approved or changed by Chinmayy.

## D4 Updates: create, then check every 1.5 seconds
- **Why:** each request is short, so host time limits don't matter, and a refresh can pick up from the saved response ID.
- **Gave up:** streaming, which would update slightly faster.

## D7 Cards
- **Progress:** fal's real state in plain words, plus Stop. No percentages.
- **Image:** the image, the model that ran, fal's estimated price, Open and Download.

## D10 Errors and retries
- **Work may still exist on fal:** "Reconnect", with the same key and body, so it is not paid for twice.
- **Work has finished or failed:** "Try again", as new work with a new key.
- **Agent asks a question:** show it, then let the user add the detail to their request. Answer forms are Phase 3.

## D11 Models and cost
- **New images (changed 28 Dec):** flux/schnell for plain photos, Nano Banana 2.1 when the image needs words. Chinmayy's rule: optimise cost, but not at the price of mediocre results.
- **Evidence:** the same poster prompt on both. Schnell ($0.003, 19s) garbled a line and repeated itself. Nano Banana 2.1 ($0.067 at 2K, 51s) got every word right.
- **Rule (Chinmayy, 28 Dec):** Nano Banana for any image with words, any change to an image, and anything complicated. Schnell only for simple new photos.
- **How it chooses:** a word check in `src/agent.js` (poster, offer, %, quoted text, exact counts, positions, collages, prompts over 40 words). Follow-ups and uploaded photos count as changes. It can guess wrong on unusual requests.
- **Key allows six models:** flux/schnell, flux/dev, Nano Banana 2.1, GPT Image 2, and the edit versions of the last two. We approve only schnell and the two Nano Banana ones.
- **Edits (approved by Chinmayy, 26 Dec):** google/nano-banana-2.1/edit, about $0.049 each. GPT Image 2 edit costs $0.15-0.22 at its default quality, so it stays blocked. Compared on price only, not on edit quality.
- **Enforcement:** fal pauses before each run; the server checks the model name and cancels anything else.
- **No price, no run (28 Dec):** if fal gives no readable price, the server cancels. Before, it counted as $0.
- **4K requests (28 Dec):** they cost about $0.14, so the server adds the budget to the message and fal makes 2K (about $0.067) instead. Checked against real fal estimates.
- **Caps:** $0.10 per run (raised from $0.08 on 28 Dec, approved by Chinmayy, because posters cost about $0.067), 3 runs per message, 100 messages a day for the whole app (resets on restart).

## D13 Empty state
- Name, look and copy come from Chinmayy's "Easel" design (27 Dec). All wording is in `public/copy.js`.
- **Changed from the design:** the "Blocked" message, because here it means a model or price was refused, not the content.
- **Posters stay (28 Dec):** they are wider than D1's product photos, but now work well enough to offer.

# Login (27 Dec 2026)
- **Choice:** one shared login ID and password, no sign-up and no Google login. Suggested by Claude after Chinmayy asked about both.
- **Why:** the brief asks for a login we hand to reviewers. Open sign-up would let strangers spend the fal credit.
- **Gave up:** separate accounts. Everyone with the login shares the daily limit.

# Photo upload (27 Dec 2026)
- **Choice:** one photo per message, approved by Chinmayy.
- **Storage:** the photo is uploaded once to fal's storage and deleted by fal after 7 days. Our server keeps no copy. Messages carry only its link.
- **Why:** no storage service to set up, and the agent needs a link it can open anyway.
- **Privacy:** the browser redraws the photo first, which removes GPS data. fal's links can be opened by anyone who has them.
- **Gave up:** photos in old chats disappear after 7 days.
- **Not yet proven:** that an AGENT key may upload to fal storage. Needs a real test once the account is unlocked.

# Camera mode and saved chats (30 Dec 2026)
- **Choice:** both moved from version 2 to version 1, asked for by Chinmayy. This replaces "no history list" in D3. Claude picked the details below.
- **Chats stay in the browser:** no database to run, and everyone shares one login, so a list on the server would show every reviewer's chats to everyone.
- **Logging out removes them:** same privacy rule as before, now with a warning first.
- **Switching chats does not stop the work:** the image is now saved for later, so it is no longer "work nobody will see". Deleting a chat does stop it.
- **Camera:** the frame is only a guide; the whole picture is kept. If the camera is blocked, the user can choose a photo instead.
- **Gave up:** seeing the same chats on a phone and a laptop.

# Home page (31 Dec 2026)
- **Choice:** visitors who are not logged in see a home page with the use case and a Log in button, asked for by Chinmayy because opening on the login form looked bland. Claude picked the layout and words.
- **Same look:** it reuses the app's fonts, colours, buttons, chat bubble and image card.
- **Drawn example, not a real result:** it cost no credit. It is clearly a drawing, and Chinmayy removed the "Example illustration" label.
