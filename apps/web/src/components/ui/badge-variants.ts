import { cva } from 'class-variance-authority';

export const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-colors [&_svg]:size-3 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'border-primary/30 bg-accent text-foreground',
        secondary: 'border-border bg-secondary text-secondary-foreground',
        outline: 'border-input bg-transparent text-secondary-foreground',
        success: 'border-success/30 bg-[var(--ff-status-success-soft)] text-success',
        warning: 'border-warning/30 bg-[var(--ff-status-warning-soft)] text-warning',
        danger: 'border-danger/30 bg-[var(--ff-status-danger-soft)] text-danger',
        info: 'border-info/30 bg-[var(--ff-status-info-soft)] text-info',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);
