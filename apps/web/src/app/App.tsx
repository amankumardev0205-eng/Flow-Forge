import { useEffect, useState } from 'react';
import { Activity, AlertCircle, CheckCircle2 } from 'lucide-react';

interface HealthStatus {
  status: string;
  database: string;
  timestamp: string;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

export function App() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function checkHealth() {
      try {
        const response = await fetch(`${API_BASE_URL}/health`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Health check failed (${response.status})`);
        }
        const payload = (await response.json()) as { data: HealthStatus };
        setHealth(payload.data);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
        setError(err instanceof Error ? err.message : 'Unable to reach API');
      }
    }

    void checkHealth();
    return () => controller.abort();
  }, []);

  return (
    <main className="min-h-screen bg-background text-foreground px-6 py-12">
      <div className="mx-auto max-w-2xl rounded-xl border border-border bg-card p-6 shadow-md">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-primary">
            <Activity className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">FlowForge</h1>
            <p className="text-sm text-muted-foreground">
              Phase 1 — Design tokens and Tailwind CSS v4 foundation active.
            </p>
          </div>
        </div>

        <section
          aria-label="API health status"
          className="mt-6 rounded-lg border border-border bg-secondary/60 p-4"
        >
          <h2 className="text-sm font-medium text-secondary-foreground">API Health</h2>
          {health ? (
            <div className="mt-3 space-y-2 text-sm text-secondary-foreground">
              <p className="flex items-center gap-2 text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Status: {health.status}</span>
              </p>
              <p>Database: {health.database}</p>
              <p className="text-xs text-muted-foreground">Timestamp: {health.timestamp}</p>
            </div>
          ) : error ? (
            <p role="alert" className="mt-3 flex items-center gap-2 text-sm text-danger">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>API unavailable: {error}</span>
            </p>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">Checking API health...</p>
          )}
        </section>
      </div>
    </main>
  );
}
