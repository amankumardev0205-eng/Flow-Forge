import { CheckSquare, LogOut, Settings, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MOCK_USER } from '@/components/layout/navigation';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function UserProfileMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`User menu for ${MOCK_USER.name}`}
          className="h-9 gap-2 rounded-full px-1.5 pr-2.5"
        >
          <Avatar size="sm">
            <AvatarFallback>{MOCK_USER.initials}</AvatarFallback>
          </Avatar>
          <span className="hidden max-w-[120px] truncate text-sm font-medium text-foreground sm:inline">
            {MOCK_USER.name}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-foreground">{MOCK_USER.name}</span>
            <span className="truncate text-xs text-muted-foreground">{MOCK_USER.email}</span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link to="/app/my-tasks">
              <CheckSquare aria-hidden="true" />
              My Tasks
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/app/settings">
              <Settings aria-hidden="true" />
              Settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem disabled>
            <User aria-hidden="true" />
            Profile (Phase 2)
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled>
          <LogOut aria-hidden="true" />
          Sign out (Phase 2)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
