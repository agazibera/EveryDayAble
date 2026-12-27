import { canSpeak, speak } from '../lib/sound.js';
import { Button } from './Button.jsx';

/** Reads text aloud. Not shown when the browser cannot do this. */
export function SpeakButton({ text, children = 'Read aloud', ...props }) {
  if (!canSpeak) return null;
  return <Button variant="quiet" icon="volume-2" onClick={() => speak(text)} {...props}>{children}</Button>;
}
