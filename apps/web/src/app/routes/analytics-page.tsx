import { BarChart3 } from 'lucide-react';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Review project progress, task totals, and overdue work."
        breadcrumbs={[{ label: 'Workspace', to: '/app/dashboard' }, { label: 'Analytics' }]}
        actions={<Badge variant="outline">Phase 8 Placeholder</Badge>}
      />

      <EmptyState
        icon={<BarChart3 />}
        title="Analytics arrive in Phase 8"
        description="Workspace and project metrics derived from persisted tasks will be displayed here."
      />
    </div>
  );
}
