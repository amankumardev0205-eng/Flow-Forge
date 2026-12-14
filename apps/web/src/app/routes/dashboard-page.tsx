import { CheckSquare, FolderKanban, LayoutDashboard } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Central workspace overview placeholder. Live metrics and task summaries will connect in Phase 8."
        breadcrumbs={[{ label: 'Workspace' }, { label: 'Dashboard' }]}
        actions={
          <Button asChild size="sm">
            <Link to="/app/projects">
              <FolderKanban aria-hidden="true" />
              View Projects
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2 text-sm font-medium text-muted-foreground">
              <span>Application Shell</span>
              <LayoutDashboard className="size-4 text-primary" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-2xl font-semibold tracking-tight text-foreground">Active</p>
            <Badge variant="info">Phase 1 Placeholder</Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2 text-sm font-medium text-muted-foreground">
              <span>Assigned Tasks</span>
              <CheckSquare className="size-4 text-primary" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-2xl font-semibold tracking-tight text-foreground">—</p>
            <CardDescription>Task management connects in Phase 4.</CardDescription>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2 text-sm font-medium text-muted-foreground">
              <span>Active Projects</span>
              <FolderKanban className="size-4 text-primary" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-2xl font-semibold tracking-tight text-foreground">—</p>
            <CardDescription>Project lists connect in Phase 4.</CardDescription>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
