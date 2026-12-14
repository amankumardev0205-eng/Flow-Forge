import { FolderKanban, KanbanSquare } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';

export default function ProjectDetailPage() {
  const { projectId = 'sample-project' } = useParams();

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Project: ${projectId}`}
        description="Project overview placeholder route."
        breadcrumbs={[
          { label: 'Workspace', to: '/app/dashboard' },
          { label: 'Projects', to: '/app/projects' },
          { label: projectId },
        ]}
        actions={
          <Button asChild size="sm">
            <Link to={`/app/projects/${projectId}/board`}>
              <KanbanSquare aria-hidden="true" />
              Kanban Board
            </Link>
          </Button>
        }
      />

      <EmptyState
        icon={<FolderKanban />}
        title="Project overview placeholder"
        description="Project details, dates, progress, and task lists will appear here in Phase 4."
        action={
          <Button asChild variant="secondary" size="sm">
            <Link to={`/app/projects/${projectId}/tasks/sample-task`}>
              Preview Task Detail Route
            </Link>
          </Button>
        }
      />
    </div>
  );
}
