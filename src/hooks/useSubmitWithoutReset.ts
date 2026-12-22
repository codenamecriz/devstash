"use client";

import { startTransition, type SubmitEventHandler } from "react";

/**
 * onSubmit handler that runs a form action without React's automatic form reset.
 * With `<form action={fn}>`, React calls form.reset() after the action, which Firefox
 * lets clear controlled inputs (e.g. the password after a failed sign-in). Keep
 * `action={formAction}` on the form too, so it still submits without JavaScript.
 */
export function useSubmitWithoutReset(
  formAction: (formData: FormData) => void,
): SubmitEventHandler<HTMLFormElement> {
  return (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget, event.nativeEvent.submitter);
    startTransition(() => formAction(formData));
  };
}
