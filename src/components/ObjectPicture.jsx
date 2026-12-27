import sprite from '../assets/objects.svg?no-inline';

/** A drawing from assets/objects.svg. The text around it gives its name. */
export function ObjectPicture({ object, colour }) {
  return (
    <svg className="object" viewBox="0 0 100 100" aria-hidden="true" style={colour && { '--tint': colour }}>
      <use href={`${sprite}#o-${object}`} />
    </svg>
  );
}
