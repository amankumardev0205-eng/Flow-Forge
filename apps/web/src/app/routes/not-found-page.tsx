import { FileQuestion } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12 text-foreground">
      <div className="w-full max-w-lg">
        <EmptyState
          icon={<FileQuestion />}
          title="404 — Page not found"
          titleAs="h1"
          description="The page you requested does not exist or may have moved."
          action={
            <Button asChild size="sm">
              <Link to="/">Return to home</Link>
            </Button>
          }
        />
      </div>
    </main>
  );
}
