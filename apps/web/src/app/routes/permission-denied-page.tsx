import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';

export default function PermissionDeniedPage() {
  return (
    <div className="py-10">
      <EmptyState
        icon={<ShieldAlert className="text-warning" />}
        title="403 — Access restricted"
        titleAs="h1"
        description="You do not have permission to view this resource. Contact a workspace owner or administrator if you believe this is unexpected."
        action={
          <Button asChild size="sm">
            <Link to="/app/dashboard">Return to Dashboard</Link>
          </Button>
        }
      />
    </div>
  );
}
