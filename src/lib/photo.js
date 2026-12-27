/**
 * photo.js – makes photos small enough to save, and draws a letter when a
 * person has no photo.
 */
import { config } from './config.js';

/**
 * Makes a photo smaller before it is saved. A phone photo can be 5 MB, which
 * is about the limit of localStorage; after resizing it is roughly 100 KB.
 */
export async function resizePhoto(file) {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file, such as a JPG or PNG.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, config.photoMaxSize / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff'; // transparent pictures get a white background
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  } catch (error) {
    console.error('Could not read the photo:', error);
    throw new Error('This picture could not be opened. Try a JPG or PNG file.', { cause: error });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function letterPicture(name) {
  const letter = (name.trim()[0] ?? '?').toUpperCase().replace(/[<&]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#E9D9E2"/><text x="200" y="265" text-anchor="middle" font-family="sans-serif" font-size="190" font-weight="700" fill="#6A2C4F">${letter}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
