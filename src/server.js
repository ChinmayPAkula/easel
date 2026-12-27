import { createApp } from "./app.js";
import { getFal } from "./agent.js";

const { LOGIN_ID: id, LOGIN_PASSWORD: password } = process.env;
// Refuse to start without a login: anyone with the link could spend the credit.
if (!id || !password || password.length < 10) {
  console.error("Add LOGIN_ID and LOGIN_PASSWORD (10 or more characters) to .env.local, then start again.");
  process.exit(1);
}

const port = process.env.PORT ?? 3000;
// Only this computer can connect, until we deploy.
createApp(getFal, { id, password }).listen(port, "127.0.0.1", (error) => {
  if (error) throw error;
  console.log(`Server on http://localhost:${port}`);
});
