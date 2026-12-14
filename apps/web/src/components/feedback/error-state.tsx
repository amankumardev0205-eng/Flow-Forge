import * as React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface ErrorStateProps extends React.ComponentProps<'section'> {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  action?: React.ReactNode;
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'We could not complete this request. Please try again.',
  onRetry,
  retryLabel = 'Try again',
  action,
  className,
  ...props
}: ErrorStateProps) {
  return (
    <section
      data-slot="error-state"
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-danger/30 bg-card px-6 py-10 text-center shadow-[var(--ff-shadow-sm)]',
        className,
      )}
      {...props}
    >
      <div
        aria-hidden="true"
        className="mb-4 inline-flex size-12 items-center justify-center rounded-xl border border-danger/30 bg-[var(--ff-status-danger-soft)] text-danger"
      >
        <AlertCircle className="size-5" />
      </div>
      <h3 className="text-base font-semibold tracking-tight text-foreground">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      {onRetry || action ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {onRetry ? (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              <RefreshCw aria-hidden="true" />
              {retryLabel}
            </Button>
          ) : null}
          {action}
        </div>
      ) : null}
    </section>
  );
}
