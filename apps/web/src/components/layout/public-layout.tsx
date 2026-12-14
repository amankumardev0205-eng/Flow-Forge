import { Suspense } from 'react';
import { Layers } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { RouteSuspenseFallback } from '@/app/routes/route-fallback';

export function PublicLayout() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border bg-card/60 px-4 backdrop-blur-md sm:px-6">
        <Link
          to="/app/dashboard"
          className="inline-flex items-center gap-2.5 rounded-lg py-1 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
        >
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-accent text-primary shadow-[var(--ff-shadow-glow)]">
            <Layers className="size-4" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight text-foreground">FlowForge</span>
        </Link>
        <Link
          to="/app/dashboard"
          className="rounded-md px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
        >
          Open Workspace Shell
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md">
          <Suspense fallback={<RouteSuspenseFallback />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      <footer className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground sm:px-6">
        FlowForge — Collaborative project management workspace
      </footer>
    </div>
  );
}
