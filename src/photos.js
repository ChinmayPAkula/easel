export const MAX_PHOTO_MB = 8;

// The browser always converts photos to JPEG, and every JPEG starts with these bytes.
const isJpeg = (bytes) => Buffer.isBuffer(bytes) && bytes.length > 3 && bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));

// Stores the photo on fal once and returns its link. We keep no copy.
export async function savePhoto(storage, bytes) {
  if (!isJpeg(bytes)) return null;
  const file = new Blob([bytes], { type: "image/jpeg" });
  return storage.upload(file, { lifecycle: { expiresIn: "7d" } }); // fal deletes it after a week
}
