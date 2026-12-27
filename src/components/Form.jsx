import { useEffect, useRef } from 'react';

/**
 * A <form> for the values of useForm(). It stops the browser from reloading the
 * page and moves the focus to the first wrong field after a failed attempt.
 */
export function Form({ form, onSubmit, children, ...props }) {
  const ref = useRef(null);
  const { failedAttempts } = form;

  useEffect(() => {
    if (failedAttempts > 0) ref.current.querySelector('[aria-invalid="true"]')?.focus();
  }, [failedAttempts]);

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit();
  }

  // noValidate: our own clear messages are shown instead of the browser's.
  return <form ref={ref} onSubmit={handleSubmit} noValidate {...props}>{children}</form>;
}
