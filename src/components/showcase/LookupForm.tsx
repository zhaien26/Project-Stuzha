import { Download } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { isValidUid } from '../../../shared/showcase-types.ts';
import { Spinner } from '../ui';

/**
 * A UID box and a button. Nothing is sent until the button is pressed. People paste a UID with spaces or a label, so
 * anything that is not a digit is dropped as they type.
 */
export function LookupForm({
  initialUid,
  busy,
  label,
  fieldLabel = 'UID',
  onSubmit,
}: {
  initialUid: string;
  busy: boolean;
  label: string;
  fieldLabel?: string;
  onSubmit: (uid: string) => void;
}) {
  const id = useId();
  const [value, setValue] = useState(initialUid);
  const [touched, setTouched] = useState(false);
  const valid = isValidUid(value);
  const showError = touched && !valid;

  useEffect(() => {
    setValue(initialUid);
    setTouched(false);
  }, [initialUid]);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTouched(true);
        if (valid && !busy) onSubmit(value);
      }}
    >
      <label htmlFor={id} className="text-sm font-medium">
        {fieldLabel}
      </label>
      <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row">
        <input
          id={id}
          className="input min-w-0 flex-1 font-mono tracking-wider tabular-nums"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          placeholder="9 or 10 digits"
          value={value}
          // Filter first and limit after: a length limit on the box itself would cut "UID: 618285856" before the label is removed.
          onChange={(event) => setValue(event.target.value.replace(/\D/g, '').slice(0, 10))}
          aria-invalid={showError}
          aria-describedby={showError ? `${id}-error` : undefined}
        />
        <button type="submit" className="btn btn-primary shrink-0" disabled={busy}>
          {busy ? <Spinner /> : <Download className="size-4" aria-hidden="true" />}
          {busy ? 'Loading…' : label}
        </button>
      </div>
      {showError && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-bad">
          A UID is 9 or 10 digits, with no spaces or letters.
        </p>
      )}
    </form>
  );
}
