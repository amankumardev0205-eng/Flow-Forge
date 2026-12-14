import { FileText } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';

export default function TaskDetailPage() {
  const { projectId = 'sample-project', taskId = 'sample-task' } = useParams();

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Task: ${taskId}`}
        description="Task detail route placeholder for fields, assignees, comments, and activity history."
        breadcrumbs={[
          { label: 'Workspace', to: '/app/dashboard' },
          { label: 'Projects', to: '/app/projects' },
          { label: projectId, to: `/app/projects/${projectId}` },
          { label: taskId },
        ]}
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link to={`/app/projects/${projectId}/board`}>Open Board</Link>
          </Button>
        }
      />

      <EmptyState
        icon={<FileText />}
        title="Task detail view arrives in Phase 4 & Phase 6"
        description="Task properties, comments, and activity timeline will render here."
      />
    </div>
  );
}
