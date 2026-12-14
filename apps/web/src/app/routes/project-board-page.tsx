import { KanbanSquare } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';

export default function ProjectBoardPage() {
  const { projectId = 'sample-project' } = useParams();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kanban Board"
        description="Board route placeholder for To Do, In Progress, In Review, and Completed columns."
        breadcrumbs={[
          { label: 'Workspace', to: '/app/dashboard' },
          { label: 'Projects', to: '/app/projects' },
          { label: projectId, to: `/app/projects/${projectId}` },
          { label: 'Board' },
        ]}
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link to={`/app/projects/${projectId}`}>Back to Project</Link>
          </Button>
        }
      />

      <EmptyState
        icon={<KanbanSquare />}
        title="Kanban board arrives in Phase 5"
        description="Drag-and-drop columns and keyboard status menus will be rendered on this route."
      />
    </div>
  );
}
