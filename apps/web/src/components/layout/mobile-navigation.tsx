import { useEffect, useState } from 'react';
import { Layers, Menu } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { APP_NAVIGATION } from '@/components/layout/navigation';
import { WorkspaceSwitcher } from '@/components/layout/workspace-switcher';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open navigation menu"
          aria-expanded={open}
          className="md:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent className="top-0 right-auto bottom-0 left-0 flex h-full max-h-none w-72 max-w-[85vw] translate-x-0 translate-y-0 flex-col justify-between gap-0 rounded-none rounded-r-xl border-y-0 border-l-0 p-0">
        <DialogTitle className="sr-only">Navigation menu</DialogTitle>
        <DialogDescription className="sr-only">
          FlowForge workspace navigation destinations
        </DialogDescription>

        <div className="flex h-16 items-center gap-2.5 border-b border-border px-4 pr-12">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-primary shadow-[var(--ff-shadow-glow)]">
            <Layers className="size-4" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight text-foreground">FlowForge</span>
        </div>

        <div className="border-b border-border p-3">
          <WorkspaceSwitcher />
        </div>

        <nav aria-label="Mobile navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
          {APP_NAVIGATION.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={item.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-sm font-medium transition-colors outline-none',
                    'focus-visible:ring-2 focus-visible:ring-ring/60',
                    isActive
                      ? 'border-primary/30 bg-accent text-foreground shadow-[var(--ff-shadow-sm)]'
                      : 'text-muted-foreground hover:bg-secondary/80 hover:text-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'size-4 shrink-0',
                        isActive
                          ? 'text-primary'
                          : 'text-muted-foreground group-hover:text-foreground',
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
          FlowForge Workspace Shell
        </div>
      </DialogContent>
    </Dialog>
  );
}
