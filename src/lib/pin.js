/**
 * pin.js – the 4-digit PIN in front of the family and caregiver pages.
 *
 * Only a hash of the PIN is saved. A hash is a one-way calculation: the PIN
 * can be checked with it, but it cannot simply be read. A 4-digit PIN protects
 * against opening the pages by accident; it is not strong security.
 */
import { config } from './config.js';

let wrongAttempts = 0;
let pausedUntil = 0;

async function hash(pin, salt) {
  if (!crypto.subtle) throw new Error('Open the app over https or from localhost to use the PIN.');
  const bytes = new TextEncoder().encode(`${salt}:${pin}`);
  const result = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(result), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Makes the { salt, hash } object that is stored in the settings. */
export async function createPin(pin) {
  const salt = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(36)).join('');
  return { salt, hash: await hash(pin, salt) };
}

/** Returns an error message, or '' when the PIN is right. */
export async function checkPin(pin, saved) {
  const wait = Math.ceil((pausedUntil - Date.now()) / 1000);
  if (wait > 0) return `Too many attempts. Wait ${wait} seconds.`;
  if (!/^\d{4}$/.test(pin)) return 'Enter 4 digits.';

  if (saved && await hash(pin, saved.salt) === saved.hash) {
    wrongAttempts = 0;
    return '';
  }
  wrongAttempts += 1;
  if (wrongAttempts >= config.maxPinAttempts) {
    wrongAttempts = 0;
    pausedUntil = Date.now() + config.pinPauseSeconds * 1000;
    return `Too many attempts. Wait ${config.pinPauseSeconds} seconds.`;
  }
  return 'This PIN is not right. Try again.';
}
