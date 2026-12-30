// ?v=2 skips copies that browsers saved before the server asked them to check for updates.
import { HOME } from "./copy.js?v=2";

for (const node of document.querySelectorAll("[data-copy]")) node.textContent = HOME[node.dataset.copy];

for (const use of HOME.uses) {
  const item = document.createElement("li");
  const title = document.createElement("strong");
  item.style.borderColor = use.colour;
  title.textContent = use.title;
  item.append(title, use.text);
  document.getElementById("uses").append(item);
}
