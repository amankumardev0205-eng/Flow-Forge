import { isRouteErrorResponse, Link, useNavigate, useRouteError } from 'react-router-dom';
import { ErrorState } from '@/components/feedback/error-state';
import { Spinner } from '@/components/feedback/spinner';
import { Button } from '@/components/ui/button';

export function RouteSuspenseFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <Spinner size="lg" label="Loading page..." showLabel />
    </div>
  );
}

export function RouteErrorFallback() {
  const error = useRouteError();
  const navigate = useNavigate();

  let title = 'Unable to load this page';
  let description = 'An unexpected routing or rendering error occurred. Please try again.';

  if (isRouteErrorResponse(error)) {
    title = `${error.status} — ${error.statusText || 'Route Error'}`;
    if (typeof error.data === 'string' && error.data.trim().length > 0) {
      description = error.data;
    }
  } else if (error instanceof Error && error.message.trim().length > 0) {
    description = error.message;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12 text-foreground">
      <div className="w-full max-w-lg">
        <ErrorState
          title={title}
          description={description}
          onRetry={() => navigate(0)}
          retryLabel="Reload page"
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/">Back to home</Link>
            </Button>
          }
        />
      </div>
    </main>
  );
}
