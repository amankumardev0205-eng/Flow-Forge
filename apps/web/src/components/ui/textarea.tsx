import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.ComponentProps<'textarea'> {
  error?: boolean;
}

export function Textarea({ className, error = false, ...props }: TextareaProps) {
  const isInvalid = error || props['aria-invalid'] === true || props['aria-invalid'] === 'true';

  return (
    <textarea
      data-slot="textarea"
      aria-invalid={isInvalid || undefined}
      className={cn(
        'flex min-h-[88px] w-full min-w-0 resize-y rounded-md border border-input bg-[var(--ff-bg-input)] px-3 py-2 text-sm text-foreground shadow-sm transition-colors outline-none',
        'placeholder:text-muted-foreground',
        'hover:border-[var(--ff-border-strong)]',
        'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35',
        'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55',
        isInvalid &&
          'border-danger text-foreground focus-visible:border-danger focus-visible:ring-danger/35',
        className,
      )}
      {...props}
    />
  );
}
