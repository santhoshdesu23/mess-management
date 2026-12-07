import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

interface FieldWrapperProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function FieldWrapper({
  id,
  label,
  required,
  hint,
  error,
  children,
}: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-[#202923]"
      >
        {label}
        {required && (
          <span className="ml-1 text-[#A63A3A]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-[#A63A3A]">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-xs text-[#6B756E]">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightAdornment?: ReactNode;
}

export function InputField({
  id,
  label,
  required,
  hint,
  error,
  leftIcon,
  rightAdornment,
  className = '',
  ...rest
}: InputProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <FieldWrapper id={id} label={label} required={required} hint={hint} error={error}>
      <div className="relative flex items-center">
        {leftIcon && (
          <span
            className="pointer-events-none absolute left-3.5 text-[#777F79]"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}
        <input
          id={id}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`h-11 w-full rounded-xl border bg-white text-sm text-[#202923] placeholder:text-[#8E9690] transition-colors focus:outline-none focus:ring-2 ${
            leftIcon ? 'pl-10' : 'pl-3.5'
          } ${rightAdornment ? 'pr-11' : 'pr-3.5'} ${
            error
              ? 'border-[#D98282] focus:border-[#A63A3A] focus:ring-[#A63A3A]/15'
              : 'border-[#DCE1D7] focus:border-[#173F35] focus:ring-[#173F35]/15'
          } ${className}`}
          {...rest}
        />
        {rightAdornment && (
          <div className="absolute right-2.5 flex items-center">{rightAdornment}</div>
        )}
      </div>
    </FieldWrapper>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function SelectField({
  id,
  label,
  required,
  hint,
  error,
  children,
  className = '',
  ...rest
}: SelectProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <FieldWrapper id={id} label={label} required={required} hint={hint} error={error}>
      <select
        id={id}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#202923] transition-colors focus:outline-none focus:ring-2 ${
          error
            ? 'border-[#D98282] focus:border-[#A63A3A] focus:ring-[#A63A3A]/15'
            : 'border-[#DCE1D7] focus:border-[#173F35] focus:ring-[#173F35]/15'
        } ${className}`}
        {...rest}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
}

export function TextareaField({
  id,
  label,
  required,
  hint,
  error,
  className = '',
  rows = 4,
  ...rest
}: TextareaProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <FieldWrapper id={id} label={label} required={required} hint={hint} error={error}>
      <textarea
        id={id}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`w-full rounded-xl border bg-white p-3.5 text-sm text-[#202923] placeholder:text-[#8E9690] transition-colors focus:outline-none focus:ring-2 ${
          error
            ? 'border-[#D98282] focus:border-[#A63A3A] focus:ring-[#A63A3A]/15'
            : 'border-[#DCE1D7] focus:border-[#173F35] focus:ring-[#173F35]/15'
        } ${className}`}
        {...rest}
      />
    </FieldWrapper>
  );
}
