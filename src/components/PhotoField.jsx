import { useState } from 'react';
import { resizePhoto } from '../lib/photo.js';
import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';

/** Choose, preview and remove a photo. The photo is made smaller first. */
export function PhotoField({ id, photo, onChange }) {
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  async function handleFile(event) {
    const input = event.target;
    const [file] = input.files;
    if (!file) return;
    setError('');
    setIsBusy(true);
    try {
      onChange(await resizePhoto(file));
    } catch (problem) {
      setError(problem.message);
    } finally {
      setIsBusy(false);
      input.value = ''; // allows choosing the same file again
    }
  }

  return (
    <div className="photo-field" aria-busy={isBusy}>
      {photo ? <img src={photo} alt="" /> : <span className="photo-empty"><Icon name="camera" /></span>}
      <div>
        <label htmlFor={id}>Photo</label>
        <input id={id} type="file" accept="image/*" onChange={handleFile} aria-describedby={error ? `${id}-error` : undefined} />
        {photo && <Button variant="quiet" size="small" onClick={() => onChange('')}>Remove photo</Button>}
        {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
      </div>
    </div>
  );
}
