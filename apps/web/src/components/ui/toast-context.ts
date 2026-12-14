import * as React from 'react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
  action?: ToastAction;
}

export interface ToastRecord extends ToastOptions {
  id: string;
  variant: ToastVariant;
  duration: number;
}

export interface ToastCallable {
  (options: ToastOptions): string;
  success: (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
  error: (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
  warning: (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
  info: (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
}

export interface ToastContextValue {
  toasts: ToastRecord[];
  toast: ToastCallable;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

export const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider.');
  }
  return context;
}
