import { useEffect, useState } from 'react';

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
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: '640px' }}>
      <h1>FlowForge</h1>
      <p>Phase 0 foundation is running.</p>
      <section aria-label="API health status">
        <h2>API Health</h2>
        {health ? (
          <ul>
            <li>Status: {health.status}</li>
            <li>Database: {health.database}</li>
            <li>Timestamp: {health.timestamp}</li>
          </ul>
        ) : error ? (
          <p role="alert">API unavailable: {error}</p>
        ) : (
          <p>Checking API health...</p>
        )}
      </section>
    </main>
  );
}
