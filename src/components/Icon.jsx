import sprite from '../assets/icons.svg?no-inline';

/** One icon from assets/icons.svg. Always decoration, so screen readers skip it. */
export function Icon({ name }) {
  return <svg className="icon" aria-hidden="true"><use href={`${sprite}#i-${name}`} /></svg>;
}
