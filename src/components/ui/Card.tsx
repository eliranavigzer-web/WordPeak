/**
 * Card — a themed surface container.
 *
 * Composes a header (optional), body, and footer (optional).
 * Can be used standalone or with the sub-components.
 *
 * Usage:
 *   <Card>Simple content</Card>
 *
 *   <Card>
 *     <CardHeader title="Title" subtitle="Subtitle" />
 *     <CardBody>Content here</CardBody>
 *     <CardFooter>Actions here</CardFooter>
 *   </Card>
 *
 *   <Card as="button" onClick={...} hoverable>Clickable card</Card>
 */

import { type ElementType, type HTMLAttributes, type ReactNode } from 'react';

// ─── Card ─────────────────────────────────────────────────────────

type CardPadding = 'none' | 'sm' | 'md' | 'lg';

interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Render as a different element (e.g. "button", "a"). */
  as?: ElementType;
  /** Adds a hover lift + glow effect. */
  hoverable?: boolean;
  /** Controls inner padding. Default: "md". */
  padding?: CardPadding;
  children: ReactNode;
}

const paddingMap: Record<CardPadding, string> = {
  none: '',
  sm: 'p-3',
  md: 'p-5',
  lg: 'p-7',
};

export function Card({
  as: Tag = 'div',
  hoverable = false,
  padding = 'md',
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <Tag
      className={[
        'bg-surface rounded-lg border border-border',
        'shadow-sm',
        paddingMap[padding],
        hoverable
          ? 'transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:border-border-focus cursor-pointer'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </Tag>
  );
}

// ─── CardHeader ───────────────────────────────────────────────────

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  /** Optional element rendered to the right/start (RTL-aware) of the title. */
  action?: ReactNode;
  className?: string;
}

export function CardHeader({ title, subtitle, action, className = '' }: CardHeaderProps) {
  return (
    <div
      className={[
        'flex items-start justify-between gap-3 mb-4',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="min-w-0">
        <h3 className="text-lg font-semibold font-display text-text-base truncate">
          {title}
        </h3>
        {subtitle && (
          <p className="text-sm text-text-secondary mt-0.5">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// ─── CardBody ─────────────────────────────────────────────────────

interface CardBodyProps {
  children: ReactNode;
  className?: string;
}

export function CardBody({ children, className = '' }: CardBodyProps) {
  return <div className={className}>{children}</div>;
}

// ─── CardFooter ───────────────────────────────────────────────────

interface CardFooterProps {
  children: ReactNode;
  className?: string;
}

export function CardFooter({ children, className = '' }: CardFooterProps) {
  return (
    <div
      className={[
        'flex items-center gap-3 mt-4 pt-4 border-t border-border',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}
