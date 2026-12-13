const PHOTO_SIZE = 480; // px, square
const MAX_BYTES = 150 * 1024;

async function decodeImage(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      // 'from-image' applies the camera's rotation, so portraits are not sideways
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch (e) {
      // Some browsers can only decode this format through an <img>
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const dataUrlBytes = (dataUrl) => Math.ceil((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75);

/** Crops the centre square of an image, video or bitmap and returns a small JPEG data URL. */
export function toSquareJpeg(source, width, height) {
  const side = Math.min(width, height);
  const size = Math.min(PHOTO_SIZE, side);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(source, (width - side) / 2, (height - side) / 2, side, side, 0, 0, size, size);

  let quality = 0.82;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrlBytes(dataUrl) > MAX_BYTES && quality > 0.4) {
    quality -= 0.12;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  return dataUrl;
}

/** Re-encoding also drops hidden photo data such as GPS location. Throws if the file is not a readable image. */
export async function fileToSquareJpeg(file) {
  const image = await decodeImage(file);
  const dataUrl = toSquareJpeg(image, image.naturalWidth || image.width, image.naturalHeight || image.height);
  image.close?.();
  return dataUrl;
}
