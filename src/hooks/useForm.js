import { useState } from 'react';

/**
 * Values and error messages of one form. Every form of the app uses it.
 * Example:
 *   const form = useForm({ name: '' });
 *   <Form form={form} onSubmit={handleSubmit}>
 *     <TextField id="name" label="Name" {...form.field('name')} />
 *   if (!form.showErrors(validate(form.values))) return;
 */
export function useForm(initialValues) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [failedAttempts, setFailedAttempts] = useState(0);

  /** Changes one value and removes its error. */
  function setValue(name, value) {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: '' }));
  }

  /** Shows the messages of a validator. Returns true when there are none. */
  function showErrors(newErrors) {
    setErrors(newErrors);
    if (Object.keys(newErrors).length === 0) return true;
    setFailedAttempts((count) => count + 1);
    return false;
  }

  /** Everything a text field or select needs. */
  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => setValue(name, event.target.value)
  });

  const checkbox = (name) => ({
    name,
    checked: values[name],
    error: errors[name],
    onChange: (event) => setValue(name, event.target.checked)
  });

  function reset(newValues = initialValues) {
    setValues(newValues);
    setErrors({});
  }

  /** Text without spaces at the beginning and end. */
  const trimmed = () => Object.fromEntries(Object.entries(values)
    .map(([name, value]) => [name, typeof value === 'string' ? value.trim() : value]));

  return { values, errors, failedAttempts, setValue, showErrors, field, checkbox, reset, trimmed };
}
