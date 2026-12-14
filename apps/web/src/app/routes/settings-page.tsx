import { Settings } from 'lucide-react';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Configure your profile and workspace preferences."
        breadcrumbs={[{ label: 'Workspace', to: '/app/dashboard' }, { label: 'Settings' }]}
        actions={<Badge variant="outline">Phase 2 & 3 Placeholder</Badge>}
      />

      <EmptyState
        icon={<Settings />}
        title="Account & workspace settings placeholder"
        description="Profile editing (Phase 2) and workspace configuration (Phase 3) will live here."
      />
    </div>
  );
}
