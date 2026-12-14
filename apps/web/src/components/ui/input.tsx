import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.ComponentProps<'input'> {
  error?: boolean;
}

export function Input({ className, type = 'text', error = false, ...props }: InputProps) {
  const isInvalid = error || props['aria-invalid'] === true || props['aria-invalid'] === 'true';

  return (
    <input
      data-slot="input"
      type={type}
      aria-invalid={isInvalid || undefined}
      className={cn(
        'flex h-9 w-full min-w-0 rounded-md border border-input bg-[var(--ff-bg-input)] px-3 py-1.5 text-sm text-foreground shadow-sm transition-colors outline-none',
        'placeholder:text-muted-foreground',
        'hover:border-[var(--ff-border-strong)]',
        'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35',
        'file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground',
        'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55',
        isInvalid &&
          'border-danger text-foreground focus-visible:border-danger focus-visible:ring-danger/35',
        className,
      )}
      {...props}
    />
  );
}
