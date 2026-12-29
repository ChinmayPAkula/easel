// Saved chats, kept in this browser only. Each has its own entry, so two open tabs do not overwrite each other.
const PREFIX = "chat:";
const MAX_CHATS = 100; // the oldest go first

export const newChat = () => ({ id: crypto.randomUUID(), conversationId: null, turns: [], updated: Date.now() });

const keys = () => Object.keys(localStorage).filter((key) => key.startsWith(PREFIX));

function read(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved?.turns) && saved.turns.length) return saved;
  } catch { /* unreadable save: skip it */ }
  return null;
}

// Newest first.
export function loadChats() {
  const old = read("chat"); // before saved chats existed, there was only one
  if (old) saveChat({ ...newChat(), ...old });
  localStorage.removeItem("chat");
  return keys().map(read).filter(Boolean).sort((a, b) => b.updated - a.updated);
}

export function saveChat(chat) {
  const text = JSON.stringify(chat);
  const others = keys().filter((key) => key !== PREFIX + chat.id)
    .sort((a, b) => (read(a)?.updated ?? 0) - (read(b)?.updated ?? 0));
  while (others.length >= MAX_CHATS) localStorage.removeItem(others.shift());
  for (;;) {
    try { return localStorage.setItem(PREFIX + chat.id, text); } catch (error) {
      if (!others.length) throw error;
      localStorage.removeItem(others.shift()); // the browser's storage is full
    }
  }
}

export const removeChat = (chat) => localStorage.removeItem(PREFIX + chat.id);

export function removeAllChats() {
  for (const key of keys()) localStorage.removeItem(key);
  localStorage.removeItem("open-chat");
}

export const getOpenId = () => localStorage.getItem("open-chat");
export const setOpenId = (id) => localStorage.setItem("open-chat", id);
