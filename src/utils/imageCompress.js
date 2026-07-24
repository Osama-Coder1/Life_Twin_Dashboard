const SUPPORTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export function isSupportedImage(file) {
  return !!file && SUPPORTED_TYPES.includes(file.type);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the selected file."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load the selected image."));
    img.src = src;
  });
}

/**
 * Downscales + re-encodes an image file to keep uploads small and fast.
 * Returns a base64 payload (no data: prefix) ready for the Gemini API,
 * plus a data URL for on-screen preview.
 */
export async function compressImage(file, { maxDimension = 1600, quality = 0.82 } = {}) {
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    const scale = maxDimension / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, width, height);

  const mimeType = "image/jpeg";
  const outDataUrl = canvas.toDataURL(mimeType, quality);
  const base64Data = outDataUrl.split(",")[1] || "";

  // Help the browser release the decoded bitmap promptly.
  canvas.width = 0;
  canvas.height = 0;
  img.src = "";

  return { base64Data, mimeType, previewUrl: outDataUrl };
}
