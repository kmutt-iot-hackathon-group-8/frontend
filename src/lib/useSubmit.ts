import { useRef, useState, type FormEvent } from "react";
import { ApiError } from "./api";

type Errors = Record<string, string>;

// The server decides what's valid. This shows its answer next to the right fields and keeps what was typed.
export function useSubmit(send: (values: Record<string, string>, form: HTMLFormElement) => Promise<void>) {
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  // Two quick presses can both arrive before the page has drawn the button as busy.
  const busy = useRef(false);

  function fail(form: HTMLFormElement, error: ApiError) {
    setErrors(error.fields);
    const named = [...form.elements].filter((element) => element instanceof HTMLElement && (element.getAttribute("name") ?? "") in error.fields);
    setMessage(named.length > 0 ? "" : error.message);
    (named[0] as HTMLElement | undefined)?.focus();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const form = event.currentTarget;
    const values: Record<string, string> = {};
    for (const [name, value] of new FormData(form, (event.nativeEvent as SubmitEvent).submitter)) if (typeof value === "string") values[name] = value;
    setPending(true);
    setErrors({});
    setMessage("");
    try {
      await send(values, form);
    } catch (error) {
      fail(form, error instanceof ApiError ? error : new ApiError(0, "Something went wrong. Please try again."));
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return { errors, message, pending, onSubmit };
}
