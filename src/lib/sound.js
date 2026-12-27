/** sound.js – a soft sound for reminders and games, and reading text aloud. */

/** Two soft notes, made by the browser itself, so no sound file is needed. */
export function playSound() {
  try {
    const audio = new AudioContext();
    [523, 659].forEach((frequency, index) => {
      const note = audio.createOscillator();
      const volume = audio.createGain();
      const start = audio.currentTime + index * 0.35;
      note.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(0.2, start + 0.05);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.8);
      note.connect(volume).connect(audio.destination);
      note.start(start);
      note.stop(start + 0.8);
    });
    setTimeout(() => audio.close(), 2000);
  } catch (error) {
    console.warn('The sound could not be played:', error.message);
  }
}

export const canSpeak = 'speechSynthesis' in window;

export const stopSpeaking = () => window.speechSynthesis?.cancel();

export function speak(text) {
  stopSpeaking();
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = 'en-GB';
  speech.rate = 0.9; // a little slower than normal
  window.speechSynthesis.speak(speech);
}
