import { Bell, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MobileNavigation } from '@/components/layout/mobile-navigation';
import { UserProfileMenu } from '@/components/layout/user-profile-menu';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export function Header() {
  return (
    <header
      data-slot="app-header"
      className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/90 px-4 backdrop-blur-md sm:px-6"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <MobileNavigation />
        <Link
          to="/app/dashboard"
          className="flex items-center gap-2 rounded-md focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none md:hidden"
        >
          <span className="inline-flex size-7 items-center justify-center rounded-md bg-accent text-primary">
            <Layers className="size-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-foreground">FlowForge</span>
        </Link>
        <span className="hidden text-xs font-medium tracking-wide text-muted-foreground uppercase md:inline">
          Workspace
        </span>
      </div>

      <div className="flex items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button asChild variant="ghost" size="icon" aria-label="Notifications">
              <Link to="/app/notifications">
                <Bell className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Notifications</TooltipContent>
        </Tooltip>

        <UserProfileMenu />
      </div>
    </header>
  );
}
