/**
 * Spinner — a CSS-only loading indicator.
 *
 * Uses the theme's primary color for the spinning arc.
 * Includes `role="status"` and a screen-reader-only label.
 */

type SpinnerSize = 'sm' | 'md' | 'lg';

interface SpinnerProps {
  size?: SpinnerSize;
  className?: string;
}

const sizeClasses: Record<SpinnerSize, string> = {
  sm: 'w-4 h-4 border-2',
  md: 'w-8 h-8 border-3',
  lg: 'w-12 h-12 border-4',
};

export function Spinner({ size = 'md', className = '' }: SpinnerProps) {
  return (
    <div role="status" className={`inline-flex items-center justify-center ${className}`}>
      <div
        className={[
          'rounded-full animate-spin',
          'border-primary border-t-transparent',
          sizeClasses[size],
        ].join(' ')}
      />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
