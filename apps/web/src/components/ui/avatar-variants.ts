import { cva } from 'class-variance-authority';

export const avatarVariants = cva(
  'relative flex shrink-0 overflow-hidden rounded-full border border-border bg-secondary select-none',
  {
    variants: {
      size: {
        xs: 'size-6 text-[10px]',
        sm: 'size-8 text-xs',
        md: 'size-9 text-xs',
        lg: 'size-11 text-sm',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  },
);
