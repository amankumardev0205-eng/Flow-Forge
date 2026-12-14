import { Layers, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { APP_NAVIGATION } from '@/components/layout/navigation';
import { WorkspaceSwitcher } from '@/components/layout/workspace-switcher';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAppDispatch, useAppSelector } from '@/hooks/use-app-store';
import { cn } from '@/lib/utils';
import { toggleSidebarCollapsed } from '@/store/ui-slice';

export function Sidebar() {
  const isCollapsed = useAppSelector((state) => state.ui.isSidebarCollapsed);
  const dispatch = useAppDispatch();

  return (
    <aside
      data-slot="sidebar"
      aria-label="Primary sidebar"
      className={cn(
        'hidden shrink-0 flex-col border-r border-border bg-card transition-[width] duration-200 md:flex',
        isCollapsed ? 'w-[76px]' : 'w-[76px] lg:w-64',
      )}
    >
      {/* Brand header */}
      <div
        className={cn(
          'flex h-16 items-center border-b border-border px-4',
          isCollapsed ? 'justify-center px-2' : 'justify-center px-2 lg:justify-start lg:px-4',
        )}
      >
        <NavLink
          to="/app/dashboard"
          aria-label="FlowForge Dashboard"
          className="flex items-center gap-2.5 rounded-lg py-1 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
        >
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-primary shadow-[var(--ff-shadow-glow)]">
            <Layers className="size-4" aria-hidden="true" />
          </span>
          <span
            className={cn(
              'text-base font-semibold tracking-tight text-foreground',
              isCollapsed ? 'hidden' : 'hidden lg:inline',
            )}
          >
            FlowForge
          </span>
        </NavLink>
      </div>

      {/* Workspace switcher */}
      <div className={cn('border-b border-border p-3', isCollapsed && 'px-2')}>
        <div className={cn(isCollapsed ? 'block' : 'block lg:hidden')}>
          <WorkspaceSwitcher compact />
        </div>
        {!isCollapsed ? (
          <div className="hidden lg:block">
            <WorkspaceSwitcher />
          </div>
        ) : null}
      </div>

      {/* Navigation items */}
      <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
        {APP_NAVIGATION.map((item) => {
          const Icon = item.icon;
          const navLink = (
            <NavLink
              key={item.id}
              to={item.to}
              aria-label={item.label}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-lg border border-transparent px-3 py-2 text-sm font-medium transition-colors outline-none',
                  'focus-visible:ring-2 focus-visible:ring-ring/60',
                  isCollapsed
                    ? 'justify-center px-0'
                    : 'justify-center px-0 lg:justify-start lg:px-3',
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
                      'size-4 shrink-0 transition-colors',
                      isActive
                        ? 'text-primary'
                        : 'text-muted-foreground group-hover:text-foreground',
                    )}
                    aria-hidden="true"
                  />
                  <span className={cn('truncate', isCollapsed ? 'hidden' : 'hidden lg:inline')}>
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          );

          return (
            <Tooltip key={item.id}>
              <TooltipTrigger asChild>{navLink}</TooltipTrigger>
              <TooltipContent
                side="right"
                className={cn(isCollapsed ? 'block' : 'block lg:hidden')}
              >
                {item.label}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </nav>

      {/* Collapse toggle (desktop) */}
      <div className="hidden border-t border-border p-3 lg:flex lg:justify-end">
        <Button
          variant="ghost"
          size={isCollapsed ? 'icon' : 'sm'}
          onClick={() => dispatch(toggleSidebarCollapsed())}
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={cn(
            'text-muted-foreground hover:text-foreground',
            !isCollapsed && 'w-full justify-start',
          )}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          ) : (
            <>
              <PanelLeftClose className="size-4" aria-hidden="true" />
              <span>Collapse sidebar</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}
