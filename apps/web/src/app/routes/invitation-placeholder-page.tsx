import { MailCheck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function InvitationPlaceholderPage() {
  const { token = 'sample-token' } = useParams();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
            <MailCheck className="size-4" aria-hidden="true" />
          </span>
          <Badge variant="outline">Phase 3 Placeholder</Badge>
        </div>
        <CardTitle as="h1" className="pt-2 text-lg">
          Workspace Invitation
        </CardTitle>
        <CardDescription>
          Public invitation route layout. Token validation and acceptance arrive in Phase 3.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">
          Invitation token route param:{' '}
          <code className="rounded bg-secondary px-1.5 py-0.5 text-secondary-foreground">
            {token}
          </code>
        </p>
      </CardContent>
      <CardFooter>
        <Button asChild size="sm">
          <Link to="/app/dashboard">Open Workspace Shell</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
