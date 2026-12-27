// Every request to our own server goes through here. fal is never called from the browser.
async function call(path, body, seconds = 30) {
  const isPhoto = body instanceof Blob;
  let response;
  try {
    response = await fetch(path, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": isPhoto ? "image/jpeg" : "application/json" } : {},
      body: isPhoto || !body ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(seconds * 1000),
    });
    const data = await response.json();
    if (response.ok) return data;
    if (data.code === "login") {
      location.replace("/login.html"); // the chat is saved and carries on after logging in
      return new Promise(() => {});
    }
    throw Object.assign(new Error(data.error), { code: data.code });
  } catch (error) {
    if (error.code && typeof error.code === "string") throw error;
    throw Object.assign(new Error("Your image may still be on its way."), { code: "uncertain" });
  }
}

export const sendMessage = (body) => call("/api/messages", body);
export const uploadPhoto = (jpeg) => call("/api/photos", jpeg, 90); // slow phone connections need longer
export const getResponse = (id) => call(`/api/responses/${id}`);
export const logOut = () => call("/api/logout", {});
export const cancelResponse = (id) => call(`/api/responses/${id}/cancel`, {});
