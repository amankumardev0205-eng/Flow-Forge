import {
  BarChart3,
  Bell,
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavDestination {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  badgeText?: string;
}

export const APP_NAVIGATION: readonly NavDestination[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    to: '/app/dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'my-tasks',
    label: 'My Tasks',
    to: '/app/my-tasks',
    icon: CheckSquare,
  },
  {
    id: 'projects',
    label: 'Projects',
    to: '/app/projects',
    icon: FolderKanban,
  },
  {
    id: 'team',
    label: 'Team',
    to: '/app/team',
    icon: Users,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    to: '/app/notifications',
    icon: Bell,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    to: '/app/analytics',
    icon: BarChart3,
  },
  {
    id: 'settings',
    label: 'Settings',
    to: '/app/settings',
    icon: Settings,
  },
];

export interface MockWorkspace {
  id: string;
  name: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  active?: boolean;
}

export const MOCK_WORKSPACES: readonly MockWorkspace[] = [
  {
    id: 'ws-flowforge-core',
    name: 'FlowForge Core',
    role: 'OWNER',
    active: true,
  },
  {
    id: 'ws-design-ops',
    name: 'Design Systems',
    role: 'ADMIN',
  },
  {
    id: 'ws-product-lab',
    name: 'Product Lab',
    role: 'MEMBER',
  },
];

export const MOCK_USER = {
  name: 'Aman Singh',
  email: 'demo@flowforge.local',
  initials: 'AS',
} as const;
