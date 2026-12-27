const form = document.getElementById("login");
const box = document.getElementById("login-error");
const button = form.querySelector("button");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  box.hidden = true;
  button.disabled = true;
  let problem = { code: "offline", error: "Check your connection and try again." };
  try {
    const response = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: form.id.value.trim(), password: form.password.value }),
    });
    if (response.ok) return location.replace("/");
    problem = await response.json();
  } catch { /* keep the offline message */ }
  box.querySelector("strong").textContent =
    problem.code === "wrong" ? "That login ID or password isn’t right" : "You couldn’t be logged in";
  box.querySelector("span span").textContent = problem.error;
  box.hidden = false;
  button.disabled = false;
});

button.disabled = false; // it starts disabled, so nobody can submit before this script is ready
