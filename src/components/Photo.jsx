import { letterPicture } from '../lib/photo.js';

/** A photo, or the first letter of the name when there is no photo. */
export function Photo({ photo, name, alt = '', className }) {
  return <img className={className} src={photo || letterPicture(name)} alt={alt} loading="lazy" />;
}
