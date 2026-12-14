import { Building2, Check, ChevronsUpDown } from 'lucide-react';
import { MOCK_WORKSPACES } from '@/components/layout/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export interface WorkspaceSwitcherProps {
  compact?: boolean;
  className?: string;
}

export function WorkspaceSwitcher({ compact = false, className }: WorkspaceSwitcherProps) {
  const activeWorkspace = MOCK_WORKSPACES.find((ws) => ws.active) ?? MOCK_WORKSPACES[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          aria-label={`Workspace: ${activeWorkspace?.name ?? 'Select workspace'}`}
          className={cn(
            'w-full justify-between gap-2 px-2.5 text-left font-normal',
            compact && 'justify-center px-0',
            className,
          )}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
              <Building2 className="size-3.5" aria-hidden="true" />
            </span>
            {!compact ? (
              <span className="truncate text-sm font-medium text-foreground">
                {activeWorkspace?.name ?? 'Workspace'}
              </span>
            ) : null}
          </span>
          {!compact ? (
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Workspaces (Preview)</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {MOCK_WORKSPACES.map((workspace) => (
          <DropdownMenuItem
            key={workspace.id}
            disabled={!workspace.active}
            className="justify-between gap-2"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Check
                className={cn('size-4 shrink-0 text-primary', !workspace.active && 'opacity-0')}
                aria-hidden="true"
              />
              <span className="truncate">{workspace.name}</span>
            </span>
            <Badge variant={workspace.active ? 'default' : 'outline'} className="text-[10px]">
              {workspace.role}
            </Badge>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled className="text-xs text-muted-foreground">
          Workspace switching arrives in Phase 3
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
