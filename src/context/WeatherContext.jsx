/**
 * WeatherContext.jsx – the current weather, or null when it is switched off,
 * too old or not available. The app also works without it.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNow } from '../hooks/useNow.js';
import { config } from '../lib/config.js';
import { fetchWeather, readSavedWeather, saveWeather } from '../lib/weather.js';
import { useStore } from './StoreContext.jsx';

const MINUTE = 60 * 1000;
const RETRY_AFTER = 5 * MINUTE;
const TOO_OLD = 180 * MINUTE;

const WeatherContext = createContext(null);
export const useWeather = () => useContext(WeatherContext);

export function WeatherProvider({ children }) {
  const { state } = useStore();
  const { town } = state.profile;
  const isOn = state.isReady && state.settings.showWeather && town !== '';
  const now = useNow();
  const [saved, setSaved] = useState(readSavedWeather);
  const lastAttempt = useRef({ town: '', at: 0 });

  /** Returns false when the weather could not be loaded. */
  const refresh = useCallback(async (forTown) => {
    lastAttempt.current = { town: forTown, at: Date.now() };
    try {
      const weather = await fetchWeather(forTown);
      saveWeather(weather);
      setSaved(weather);
      return true;
    } catch (error) {
      console.warn('Weather is not available:', error.message);
      return false;
    }
  }, []);

  // Runs every minute (because "now" changes) and when the town changes.
  useEffect(() => {
    if (!isOn) return;
    const isFresh = saved?.town === town && now - saved.at < config.weatherMaxAge * MINUTE;
    const triedRecently = lastAttempt.current.town === town && now - lastAttempt.current.at < RETRY_AFTER;
    if (!isFresh && !triedRecently) refresh(town);
  }, [isOn, town, saved, now, refresh]);

  const isUsable = isOn && saved?.town === town && now - saved.at < TOO_OLD;
  const value = useMemo(() => ({ weather: isUsable ? saved : null, refresh }), [isUsable, saved, refresh]);
  return <WeatherContext value={value}>{children}</WeatherContext>;
}
