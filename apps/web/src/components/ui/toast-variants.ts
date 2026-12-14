import { cva } from 'class-variance-authority';

export const toastVariants = cva(
  'pointer-events-auto relative flex w-full items-start gap-3 rounded-xl border bg-popover p-4 text-popover-foreground shadow-[var(--ff-shadow-lg)] transition-all',
  {
    variants: {
      variant: {
        success: 'border-success/35',
        error: 'border-danger/40',
        warning: 'border-warning/35',
        info: 'border-info/35',
      },
    },
    defaultVariants: {
      variant: 'info',
    },
  },
);
