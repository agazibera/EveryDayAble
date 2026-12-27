import { Icon } from './Icon.jsx';

/** Shown inside a list that has no items. It says what to do next. */
export function EmptyState({ icon, title, children }) {
  return <li className="empty"><Icon name={icon} /><h3>{title}</h3><p>{children}</p></li>;
}
