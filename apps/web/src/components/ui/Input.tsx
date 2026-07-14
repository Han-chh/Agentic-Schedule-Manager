import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

type BaseFieldProps = {
  label: string;
  error?: string;
};

type InputProps = BaseFieldProps & InputHTMLAttributes<HTMLInputElement>;

type TextareaProps = BaseFieldProps &
  TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Input({ label, error, id, ...props }: InputProps) {
  const inputId = id ?? props.name ?? label;
  return (
    <label className="input-field" htmlFor={inputId}>
      <span className="input-label">{label}</span>
      <input
        className="input-control"
        id={inputId}
        aria-invalid={Boolean(error)}
        autoComplete="off"
        {...props}
      />
      {error ? <span className="input-error">{error}</span> : null}
    </label>
  );
}

export function Textarea({ label, error, id, ...props }: TextareaProps) {
  const inputId = id ?? props.name ?? label;
  return (
    <label className="input-field" htmlFor={inputId}>
      <span className="input-label">{label}</span>
      <textarea
        className="input-control"
        id={inputId}
        aria-invalid={Boolean(error)}
        autoComplete="off"
        {...props}
      />
      {error ? <span className="input-error">{error}</span> : null}
    </label>
  );
}
