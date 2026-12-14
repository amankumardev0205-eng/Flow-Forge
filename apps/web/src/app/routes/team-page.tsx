import { Users } from 'lucide-react';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';

export default function TeamPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Team"
        description="Manage workspace members, roles, and pending invitations."
        breadcrumbs={[{ label: 'Workspace', to: '/app/dashboard' }, { label: 'Team' }]}
        actions={<Badge variant="outline">Phase 3 Placeholder</Badge>}
      />

      <EmptyState
        icon={<Users />}
        title="Team directory arrives in Phase 3"
        description="Workspace member lists, role management, and invitation workflows will be added here."
      />
    </div>
  );
}
