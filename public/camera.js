import { CAMERA } from "./copy.js";

const $ = (id) => document.getElementById(id);
let stream = null;
let shot = null; // { file, url } once a photo is taken
let visit = 0; // goes up on every open and close, so a slow camera cannot start after closing

// state: "starting" | "live" | "taken" | "failed"
function show(state) {
  $("camera-video").hidden = state === "taken" || state === "failed";
  $("camera-frame").hidden = state !== "live";
  $("camera-photo").hidden = state !== "taken";
  $("camera-shutter").hidden = state === "taken" || state === "failed";
  $("camera-shutter").disabled = state !== "live";
  $("camera-retake").hidden = $("camera-use").hidden = state !== "taken";
  $("camera-choose").hidden = state !== "failed";
  $("camera-hint").textContent = CAMERA[state];
}

function stopStream() {
  for (const track of stream?.getTracks() ?? []) track.stop(); // turns the camera light off
  stream = null;
  $("camera-video").srcObject = null;
}

function dropShot() {
  if (shot) URL.revokeObjectURL(shot.url);
  shot = null;
  $("camera-photo").removeAttribute("src");
}

// Cleans up straight away, without waiting for the browser's "close" event.
function close() {
  visit++;
  stopStream();
  dropShot();
  if ($("camera").open) $("camera").close();
}

async function start() {
  const mine = ++visit;
  dropShot();
  show("starting");
  try {
    // "environment" is the back camera. Laptops use the one they have.
    const video = { facingMode: { ideal: "environment" }, width: { ideal: 2048 }, height: { ideal: 1536 } };
    const opened = await navigator.mediaDevices.getUserMedia({ video, audio: false });
    if (mine !== visit) return opened.getTracks().forEach((track) => track.stop());
    stream = opened;
    $("camera-video").srcObject = opened;
    await $("camera-video").play();
    if (mine === visit) show("live");
  } catch {
    if (mine !== visit) return;
    stopStream();
    show("failed"); // not allowed, no camera, or in use by another app
  }
}

function takeShot() {
  const mine = visit;
  const video = $("camera-video");
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);
  $("camera-shutter").disabled = true;
  canvas.toBlob((blob) => {
    if (mine !== visit) return;
    stopStream();
    if (!blob) return show("failed");
    shot = { file: new File([blob], CAMERA.name, { type: "image/jpeg" }), url: URL.createObjectURL(blob) };
    $("camera-photo").src = shot.url;
    show("taken");
    $("camera-use").focus();
  }, "image/jpeg", 0.92);
}

export function setUpCamera({ onPhoto, onChoose }) {
  const dialog = $("camera");
  $("open-camera").addEventListener("click", () => { dialog.showModal(); start(); });
  $("camera-close").addEventListener("click", close);
  $("camera-shutter").addEventListener("click", takeShot);
  $("camera-retake").addEventListener("click", start);
  $("camera-use").addEventListener("click", () => { const { file } = shot; close(); onPhoto(file); });
  $("camera-choose").addEventListener("click", () => { close(); onChoose(); });
  dialog.addEventListener("close", () => { if (!dialog.open) close(); }); // Escape, or Back on Android
}
