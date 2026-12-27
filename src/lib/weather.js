/**
 * weather.js – gets the weather from Open-Meteo (free, no account or key).
 * Only the name of the town leaves the device.
 */
import { config } from './config.js';

/** Weather codes of the World Meteorological Organization, as simple words. */
function describe(code) {
  if (code === 0) return { label: 'Clear sky', icon: 'sun' };
  if (code <= 2) return { label: 'Some clouds', icon: 'cloud-sun' };
  if (code === 3) return { label: 'Cloudy', icon: 'cloud' };
  if (code <= 48) return { label: 'Foggy', icon: 'cloud-fog' };
  if (code <= 67 || (code >= 80 && code <= 82)) return { label: 'Rain', icon: 'cloud-rain' };
  if (code <= 77 || code === 85 || code === 86) return { label: 'Snow', icon: 'cloud-snow' };
  return { label: 'Thunderstorm', icon: 'cloud-lightning' };
}

/** The last weather that was fetched, or null. */
export function readSavedWeather() {
  try {
    return JSON.parse(localStorage.getItem(config.weatherKey));
  } catch {
    return null;
  }
}

export function saveWeather(weather) {
  try {
    localStorage.setItem(config.weatherKey, JSON.stringify(weather));
  } catch { /* the weather can be fetched again, so this is not a problem */ }
}

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`The weather service answered with ${response.status}`);
  return response.json();
}

/** Town -> coordinates -> weather. Throws an error when a step fails. */
export async function fetchWeather(town) {
  const search = await getJson(
    `https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=${encodeURIComponent(town)}`);
  const place = search.results?.[0];
  if (!place) throw new Error('Town not found');
  const { current: now } = await getJson('https://api.open-meteo.com/v1/forecast'
    + `?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code&timezone=auto`);
  return { town, at: Date.now(), temperature: Math.round(now.temperature_2m), ...describe(now.weather_code) };
}
