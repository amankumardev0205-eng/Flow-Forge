import { FolderKanban, KanbanSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function ProjectsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="Organize team initiatives, project members, and Kanban boards."
        breadcrumbs={[{ label: 'Workspace', to: '/app/dashboard' }, { label: 'Projects' }]}
        actions={<Badge variant="outline">Phase 4 Placeholder</Badge>}
      />

      <EmptyState
        icon={<FolderKanban />}
        title="Projects workspace placeholder"
        description="Project creation and membership management will be wired in Phase 4. You can preview the nested project and board routes below."
        action={
          <Button asChild size="sm">
            <Link to="/app/projects/sample-project">Open Sample Project Route</Link>
          </Button>
        }
        secondaryAction={
          <Button asChild variant="secondary" size="sm">
            <Link to="/app/projects/sample-project/board">
              <KanbanSquare aria-hidden="true" />
              Preview Board Route
            </Link>
          </Button>
        }
      />
    </div>
  );
}
