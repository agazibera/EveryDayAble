import { Icon } from './Icon.jsx';

/** One row in a caregiver list. children: badges and buttons on the right. */
export function Record({ icon, picture, title, text, note, status, children }) {
  return (
    <li className="record" data-status={status}>
      {picture ?? <span className="record-icon"><Icon name={icon} /></span>}
      <div className="record-main">
        <h3>{title}</h3>
        <p>{text}</p>
        {note && <p className="muted">{note}</p>}
      </div>
      <div className="record-side">{children}</div>
    </li>
  );
}
