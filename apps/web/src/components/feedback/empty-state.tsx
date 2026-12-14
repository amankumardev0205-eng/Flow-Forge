import * as React from 'react';
import { cn } from '@/lib/utils';

export interface EmptyStateProps extends React.ComponentProps<'section'> {
  icon?: React.ReactNode;
  title: string;
  titleAs?: 'h1' | 'h2' | 'h3';
  description?: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
}

export function EmptyState({
  icon,
  title,
  titleAs = 'h3',
  description,
  action,
  secondaryAction,
  className,
  ...props
}: EmptyStateProps) {
  const TitleTag = titleAs;

  return (
    <section
      data-slot="empty-state"
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/60 px-6 py-10 text-center',
        className,
      )}
      {...props}
    >
      {icon ? (
        <div
          aria-hidden="true"
          className="mb-4 inline-flex size-12 items-center justify-center rounded-xl border border-border bg-secondary/80 text-primary shadow-[var(--ff-shadow-sm)] [&_svg]:size-5"
        >
          {icon}
        </div>
      ) : null}
      <TitleTag className="text-base font-semibold tracking-tight text-foreground">
        {title}
      </TitleTag>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action || secondaryAction ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </section>
  );
}
