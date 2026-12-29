import { uploadPhoto } from "./api.js";
import { PHOTO } from "./copy.js";

const $ = (id) => document.getElementById(id);
const MAX_MB = 20;
const MAX_SIDE = 2048;
let photo = null; // { status: "uploading" | "ready" | "failed", name, preview, file, link }
let changed = () => {};

export const isPhotoBusy = () => Boolean(photo) && photo.status !== "ready";
export const hasPhoto = () => Boolean(photo);

// Gives the uploaded link to the message being sent and empties the tray.
export function takePhoto() {
  const link = photo?.link ?? null;
  clearPhoto();
  return link;
}

export function clearPhoto() {
  if (photo?.file) URL.revokeObjectURL(photo.preview);
  photo = null;
  $("photo-file").value = "";
  draw();
}

// Puts an already uploaded photo back, for "Edit my request". Nothing is uploaded again.
export function restorePhoto(link) {
  clearPhoto();
  if (link) photo = { status: "ready", name: PHOTO.yours, preview: link.url, link };
  draw();
}

export async function choosePhoto(file) {
  if (!file) return;
  clearPhoto();
  if (file.size > MAX_MB * 1024 * 1024) return draw(PHOTO.large);
  const mine = { status: "uploading", name: file.name, preview: URL.createObjectURL(file), file };
  photo = mine;
  draw();
  try {
    mine.jpeg = await shrink(file);
  } catch {
    if (photo === mine) { clearPhoto(); draw(PHOTO.type); }
    return;
  }
  await upload(mine);
}

async function upload(mine) {
  if (photo !== mine) return; // removed or replaced meanwhile
  mine.status = "uploading";
  draw();
  try {
    mine.link = await uploadPhoto(mine.jpeg);
    mine.status = "ready";
  } catch (error) {
    mine.status = "failed";
    // The "uncertain" words are about images, not uploads, so keep the plain message for that one.
    mine.reason = error.code === "uncertain" ? "" : error.message;
  }
  if (photo === mine) draw();
}

// Redrawing the photo makes it smaller and drops hidden data such as GPS location.
async function shrink(file) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const paint = canvas.getContext("2d");
  paint.fillStyle = "#fff"; // see-through areas become white, because JPEG has no transparency
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail()), "image/jpeg", 0.9));
}

function draw(error) {
  $("photo-error").hidden = !error;
  if (error) [$("photo-error").querySelector("strong").textContent, $("photo-error").querySelector("span span").textContent] = error;
  $("photo-tray").hidden = !photo;
  if (photo) {
    if ($("photo-preview").src !== photo.preview) $("photo-preview").src = photo.preview;
    $("photo-tray").querySelector(".spinner").hidden = photo.status !== "uploading";
    $("photo-name").textContent = photo.name;
    $("photo-status").textContent = (photo.status === "failed" && photo.reason) || PHOTO[photo.status];
    $("photo-retry").hidden = photo.status !== "failed";
  }
  changed();
}

export function setUpPhotos(onChange) {
  changed = onChange;
  $("attach").addEventListener("click", () => $("photo-file").click());
  $("photo-file").addEventListener("change", (event) => choosePhoto(event.target.files[0]));
  $("photo-remove").addEventListener("click", clearPhoto);
  $("photo-retry").addEventListener("click", () => upload(photo));
}
