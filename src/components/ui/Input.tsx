/**
 * Input — themed text input with label and error support.
 *
 * Integrates with react-hook-form via standard ref forwarding.
 * Also exports a Textarea variant sharing the same styling.
 *
 * Usage:
 *   <Input label="Email" type="email" {...register('email')} error={errors.email?.message} />
 *   <Textarea label="Notes" rows={4} {...register('notes')} />
 */

import {
  forwardRef,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
  type ReactNode,
} from 'react';

// ─── Shared base styles ───────────────────────────────────────────

const baseInputClasses = [
  'w-full',
  'bg-surface text-text-base',
  'border border-border rounded-md',
  'px-4 py-2.5',
  'font-primary text-base',
  'placeholder:text-text-secondary/50',
  'transition-colors duration-150',
  'focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-border-focus/20',
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ');

const errorInputClasses = 'border-error focus:border-error focus:ring-error/20';

// ─── Input ────────────────────────────────────────────────────────

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  /** Hint text below the input (hidden when error is present). */
  hint?: string;
  /** Element rendered inside the input on the start side. */
  iconStart?: ReactNode;
  /** Element rendered inside the input on the end side. */
  iconEnd?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, iconStart, iconEnd, className = '', id, ...rest }, ref) => {
    // Generate a stable id if one isn't provided (for label association)
    const inputId = id ?? (label ? `input-${label.replace(/\s+/g, '-').toLowerCase()}` : undefined);

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-text-base mb-1.5"
          >
            {label}
          </label>
        )}

        <div className="relative">
          {iconStart && (
            <span className="absolute inset-y-0 start-0 flex items-center ps-3 text-text-secondary pointer-events-none [&_svg]:w-5 [&_svg]:h-5">
              {iconStart}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            className={[
              baseInputClasses,
              error ? errorInputClasses : '',
              iconStart ? 'ps-10' : '',
              iconEnd ? 'pe-10' : '',
              className,
            ]
              .filter(Boolean)
              .join(' ')}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            {...rest}
          />

          {iconEnd && (
            <span className="absolute inset-y-0 end-0 flex items-center pe-3 text-text-secondary pointer-events-none [&_svg]:w-5 [&_svg]:h-5">
              {iconEnd}
            </span>
          )}
        </div>

        {error && (
          <p id={`${inputId}-error`} className="text-sm text-error mt-1" role="alert">
            {error}
          </p>
        )}

        {!error && hint && (
          <p className="text-sm text-text-secondary mt-1">{hint}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

// ─── Textarea ─────────────────────────────────────────────────────

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className = '', id, ...rest }, ref) => {
    const inputId = id ?? (label ? `textarea-${label.replace(/\s+/g, '-').toLowerCase()}` : undefined);

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-text-base mb-1.5"
          >
            {label}
          </label>
        )}

        <textarea
          ref={ref}
          id={inputId}
          className={[
            baseInputClasses,
            'resize-y min-h-[80px]',
            error ? errorInputClasses : '',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...rest}
        />

        {error && (
          <p id={`${inputId}-error`} className="text-sm text-error mt-1" role="alert">
            {error}
          </p>
        )}

        {!error && hint && (
          <p className="text-sm text-text-secondary mt-1">{hint}</p>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
