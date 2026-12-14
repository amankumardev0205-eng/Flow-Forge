import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export type SpinnerSize = 'sm' | 'md' | 'lg';

const SIZE_CLASSES: Record<SpinnerSize, string> = {
  sm: 'size-4',
  md: 'size-6',
  lg: 'size-8',
};

export interface SpinnerProps extends React.ComponentProps<'span'> {
  size?: SpinnerSize;
  label?: string;
  showLabel?: boolean;
}

export function Spinner({
  className,
  size = 'md',
  label = 'Loading...',
  showLabel = false,
  ...props
}: SpinnerProps) {
  return (
    <span
      data-slot="spinner"
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-2 text-muted-foreground', className)}
      {...props}
    >
      <Loader2
        className={cn('animate-spin text-primary motion-reduce:animate-none', SIZE_CLASSES[size])}
        aria-hidden="true"
      />
      <span className={showLabel ? 'text-sm text-secondary-foreground' : 'sr-only'}>{label}</span>
    </span>
  );
}
