/** fields.jsx – form fields with a label, a hint and an error message. */

/** Ids of the hint and the error, so screen readers read them with the field. */
const describedBy = (id, hint, error) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;

function FieldError({ id, error }) {
  return error ? <p className="field-error" id={`${id}-error`}>{error}</p> : null;
}

/** as: 'input' (default) or 'textarea' */
export function TextField({ id, label, hint, error, as: Tag = 'input', className = '', children, ...props }) {
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      <Tag id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error)} {...props} />
      {hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
      <FieldError id={id} error={error} />
    </div>
  );
}

/** options: { value: text }. Text and numbers both work as value. */
export function SelectField({ id, label, options, error, ...props }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} {...props}>
        {Object.entries(options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
      <FieldError id={id} error={error} />
    </div>
  );
}

export function Checkbox({ id, error, children, ...props }) {
  return (
    <div className="field">
      <label className="check">
        <input id={id} type="checkbox" aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, '', error)} {...props} />
        <span>{children}</span>
      </label>
      <FieldError id={id} error={error} />
    </div>
  );
}

/**
 * A group of checkboxes or radio buttons that look like small buttons.
 * options: [[value, text], …]   isChecked and onSelect get the value.
 */
export function OptionGroup({ id, legend, type, options, isChecked, onSelect, error }) {
  return (
    <fieldset className="field" id={id}>
      <legend>{legend}</legend>
      <div className="option-row">
        {options.map(([value, text]) => (
          <label className="option" key={value}>
            <input type={type} name={id} value={value} checked={isChecked(value)}
              aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, '', error)}
              onChange={() => onSelect(value)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
      <FieldError id={id} error={error} />
    </fieldset>
  );
}
