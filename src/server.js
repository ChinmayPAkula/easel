import { createApp } from "./app.js";
import { getFal } from "./agent.js";

const { LOGIN_ID: id, LOGIN_PASSWORD: password } = process.env;
// Refuse to start without a login: anyone with the link could spend the credit.
if (!id || !password || password.length < 10) {
  console.error("Add LOGIN_ID and LOGIN_PASSWORD (10 or more characters) to .env.local, then start again.");
  process.exit(1);
}

const port = process.env.PORT ?? 3000;
// On your own computer, only you can connect. Render sets RENDER, and must reach the app from outside.
const host = process.env.RENDER ? "0.0.0.0" : "127.0.0.1";
createApp(getFal, { id, password }).listen(port, host, (error) => {
  if (error) throw error;
  console.log(`Server on http://localhost:${port}`);
});
