import { Bell } from 'lucide-react';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';

export default function NotificationsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Track task assignments and workspace updates."
        breadcrumbs={[{ label: 'Workspace', to: '/app/dashboard' }, { label: 'Notifications' }]}
        actions={<Badge variant="outline">Phase 7 Placeholder</Badge>}
      />

      <EmptyState
        icon={<Bell />}
        title="No notifications yet"
        description="In-app assignment notifications and read/unread controls will connect in Phase 7."
      />
    </div>
  );
}
