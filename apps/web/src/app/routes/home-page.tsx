import { CheckCircle2, Layers } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12 text-foreground">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
                <Layers className="size-5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>FlowForge</CardTitle>
                <CardDescription>Collaborative project management workspace</CardDescription>
              </div>
            </div>
            <Badge variant="success">
              <CheckCircle2 aria-hidden="true" />
              Ready
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-secondary-foreground">
            State providers (Redux Toolkit, TanStack Query, Toast) and lazy-loaded routing are
            configured. Application shell layouts and navigation routes will be added in Milestone
            1.5.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
