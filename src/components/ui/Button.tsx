/**
 * Button — the primary interactive element.
 *
 * All colors reference CSS-variable-backed Tailwind tokens so they
 * automatically adapt when the active theme changes.
 *
 * Supports: primary | secondary | outline | ghost variants,
 *           sm | md | lg sizes, loading state, full-width, and icons.
 */

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Spinner } from './Spinner';

// ─── Types ────────────────────────────────────────────────────────

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner and disables the button. */
  loading?: boolean;
  /** Stretches the button to 100% width. */
  fullWidth?: boolean;
  /** Optional icon rendered before the label. */
  iconStart?: ReactNode;
  /** Optional icon rendered after the label. */
  iconEnd?: ReactNode;
}

// ─── Style maps ───────────────────────────────────────────────────

const variantClasses: Record<ButtonVariant, string> = {
  primary: [
    'bg-primary text-text-on-primary',
    'hover:bg-primary-hover active:bg-primary-hover',
    'shadow-sm hover:shadow-md',
  ].join(' '),

  secondary: [
    'bg-secondary text-text-on-primary',
    'hover:bg-secondary-hover active:bg-secondary-hover',
    'shadow-sm hover:shadow-md',
  ].join(' '),

  outline: [
    'bg-transparent text-primary',
    'border-2 border-primary',
    'hover:bg-primary-light active:bg-primary-light',
  ].join(' '),

  ghost: [
    'bg-transparent text-text-secondary',
    'hover:bg-surface-hover hover:text-text-base',
    'active:bg-surface-hover',
  ].join(' '),
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-sm gap-1.5 min-h-[36px]',
  md: 'px-5 py-2.5 text-base gap-2 min-h-[44px]',
  lg: 'px-7 py-3.5 text-lg gap-2.5 min-h-[52px]',
};

const iconSizeClasses: Record<ButtonSize, string> = {
  sm: '[&_svg]:w-4 [&_svg]:h-4',
  md: '[&_svg]:w-5 [&_svg]:h-5',
  lg: '[&_svg]:w-6 [&_svg]:h-6',
};

// ─── Component ────────────────────────────────────────────────────

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      fullWidth = false,
      iconStart,
      iconEnd,
      disabled,
      className = '',
      children,
      ...rest
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={[
          // Base
          'inline-flex items-center justify-center',
          'font-medium font-primary',
          'rounded-md',
          'select-none cursor-pointer',
          'transition-all duration-150 ease-out',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus',
          // Variant + size
          variantClasses[variant],
          sizeClasses[size],
          iconSizeClasses[size],
          // Modifiers
          fullWidth ? 'w-full' : '',
          isDisabled ? 'opacity-50 pointer-events-none' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      >
        {loading ? (
          <Spinner size={size === 'lg' ? 'md' : 'sm'} />
        ) : iconStart ? (
          <span className="shrink-0">{iconStart}</span>
        ) : null}

        {children && <span>{children}</span>}

        {!loading && iconEnd && <span className="shrink-0">{iconEnd}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
