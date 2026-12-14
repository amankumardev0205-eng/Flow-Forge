import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors select-none outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-55 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-sm hover:bg-[var(--ff-accent-hover)] active:bg-[var(--ff-accent-active)]',
        secondary:
          'border border-border bg-secondary text-secondary-foreground shadow-sm hover:border-[var(--ff-border-strong)] hover:bg-[var(--ff-bg-subtle)] active:bg-secondary',
        outline:
          'border border-input bg-transparent text-foreground hover:border-[var(--ff-border-strong)] hover:bg-secondary/70 active:bg-secondary',
        ghost:
          'text-secondary-foreground hover:bg-secondary/80 hover:text-foreground active:bg-muted',
        destructive:
          'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 active:bg-destructive/80 focus-visible:ring-danger/50',
        link: 'text-primary underline-offset-4 hover:text-[var(--ff-accent-electric)] hover:underline',
      },
      size: {
        sm: 'h-8 rounded-md px-3 text-xs',
        default: 'h-9 px-4 py-2',
        lg: 'h-10 rounded-md px-5 text-sm',
        icon: 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);
