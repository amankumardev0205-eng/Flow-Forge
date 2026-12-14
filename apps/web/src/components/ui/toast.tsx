import * as React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import {
  ToastContext,
  type ToastCallable,
  type ToastOptions,
  type ToastRecord,
  type ToastVariant,
} from '@/components/ui/toast-context';
import { toastVariants } from '@/components/ui/toast-variants';
import { cn } from '@/lib/utils';

const DEFAULT_DURATION_MS = 5000;
const MAX_VISIBLE_TOASTS = 5;

const VARIANT_ICONS: Record<ToastVariant, React.ComponentType<{ className?: string }>> = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const VARIANT_ICON_CLASSES: Record<ToastVariant, string> = {
  success: 'text-success',
  error: 'text-danger',
  warning: 'text-warning',
  info: 'text-info',
};

function createToastId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

interface ToastItemProps {
  item: ToastRecord;
  onDismiss: (id: string) => void;
}

function ToastItem({ item, onDismiss }: ToastItemProps) {
  const [isPaused, setIsPaused] = React.useState(false);

  React.useEffect(() => {
    if (isPaused || item.duration <= 0 || !Number.isFinite(item.duration)) {
      return;
    }

    const timer = window.setTimeout(() => {
      onDismiss(item.id);
    }, item.duration);

    return () => window.clearTimeout(timer);
  }, [isPaused, item.duration, item.id, onDismiss]);

  const Icon = VARIANT_ICONS[item.variant];
  const isAssertive = item.variant === 'error';

  return (
    <div
      data-slot="toast"
      data-variant={item.variant}
      role={isAssertive ? 'alert' : 'status'}
      aria-live={isAssertive ? 'assertive' : 'polite'}
      aria-atomic="true"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className={cn(toastVariants({ variant: item.variant }))}
    >
      <Icon
        className={cn('mt-0.5 size-4 shrink-0', VARIANT_ICON_CLASSES[item.variant])}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm leading-snug font-medium text-foreground">{item.title}</p>
        {item.description ? (
          <p className="text-xs leading-relaxed text-muted-foreground">{item.description}</p>
        ) : null}
        {item.action ? (
          <button
            type="button"
            onClick={() => {
              item.action?.onClick();
              onDismiss(item.id);
            }}
            className="mt-1 inline-flex text-xs font-medium text-primary underline-offset-4 hover:text-[var(--ff-accent-electric)] hover:underline focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
          >
            {item.action.label}
          </button>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export interface ToastProviderProps {
  children: React.ReactNode;
  maxToasts?: number;
}

export function ToastProvider({ children, maxToasts = MAX_VISIBLE_TOASTS }: ToastProviderProps) {
  const [toasts, setToasts] = React.useState<ToastRecord[]>([]);

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const dismissAll = React.useCallback(() => {
    setToasts([]);
  }, []);

  const addToast = React.useCallback(
    (options: ToastOptions): string => {
      const id = createToastId();
      const record: ToastRecord = {
        ...options,
        id,
        variant: options.variant ?? 'info',
        duration: options.duration ?? DEFAULT_DURATION_MS,
      };
      setToasts((prev) => [...prev.slice(-(maxToasts - 1)), record]);
      return id;
    },
    [maxToasts],
  );

  const toast = React.useMemo<ToastCallable>(() => {
    const fn = ((options: ToastOptions) => addToast(options)) as ToastCallable;
    fn.success = (title, options) => addToast({ ...options, title, variant: 'success' });
    fn.error = (title, options) => addToast({ ...options, title, variant: 'error' });
    fn.warning = (title, options) => addToast({ ...options, title, variant: 'warning' });
    fn.info = (title, options) => addToast({ ...options, title, variant: 'info' });
    return fn;
  }, [addToast]);

  const contextValue = React.useMemo(
    () => ({ toasts, toast, dismiss, dismissAll }),
    [toasts, toast, dismiss, dismissAll],
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div
        data-slot="toast-viewport"
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6"
      >
        {toasts.map((item) => (
          <ToastItem key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
