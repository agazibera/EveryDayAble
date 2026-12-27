import { ObjectPicture } from '../../../components/ObjectPicture.jsx';
import { objects } from '../../../lib/games.js';

/**
 * A picture of a shelf with things on it.
 * places: [{ object, colour } or null]   label: text for screen readers
 * renderPlace: optional, draws a place in another way, for example as a button
 */
export function Shelf({ places, label, renderPlace }) {
  const names = places.filter(Boolean).map(({ object }) => objects[object].name.toLowerCase()).join(', ');
  const props = renderPlace ? { role: 'group', 'aria-label': label } : { role: 'img', 'aria-label': `${label}: ${names}` };
  return (
    <div className="shelf" {...props}>
      {places.map((place, index) => (
        <div className="shelf-place" key={index}>
          {renderPlace ? renderPlace(place, index) : place && <ObjectPicture {...place} />}
        </div>
      ))}
    </div>
  );
}
