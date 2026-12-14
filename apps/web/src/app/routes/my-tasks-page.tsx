import { CheckSquare } from 'lucide-react';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';

export default function MyTasksPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="My Tasks"
        description="Personal view of tasks assigned to you across the active workspace."
        breadcrumbs={[{ label: 'Workspace', to: '/app/dashboard' }, { label: 'My Tasks' }]}
        actions={<Badge variant="outline">Phase 4 Placeholder</Badge>}
      />

      <EmptyState
        icon={<CheckSquare />}
        title="No tasks loaded yet"
        description="Personal task lists, filters, sorting, and status updates will be enabled once task APIs are implemented."
      />
    </div>
  );
}
