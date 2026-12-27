import { Link } from 'react-router';
import { Icon } from './Icon.jsx';

const classesFor = (variant, size) => `button button-${variant}${size ? ` button-${size}` : ''}`;

/**
 * variant: primary, secondary, quiet, danger …   size: small or large
 * label: longer text for screen readers, for example "Edit: Breakfast"
 */
export function Button({ variant = 'secondary', size, icon, label, className = '', children, ...props }) {
  return (
    <button type="button" className={`${classesFor(variant, size)} ${className}`} aria-label={label} {...props}>
      {icon && <Icon name={icon} />}{children}
    </button>
  );
}

/** A link that looks like a button. */
export function LinkButton({ variant = 'secondary', size, icon, className = '', children, ...props }) {
  return (
    <Link className={`${classesFor(variant, size)} ${className}`} {...props}>
      {icon && <Icon name={icon} />}{children}
    </Link>
  );
}
