import type { CorsOptions } from 'cors';

export function parseAllowedOrigins(clientUrl: string): string[] {
  const origins: string[] = [];

  for (const rawItem of clientUrl.split(',')) {
    const trimmed = rawItem.trim();
    if (!trimmed) {
      continue;
    }

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        if (!origins.includes(parsed.origin)) {
          origins.push(parsed.origin);
        }
      }
    } catch {
      // Ignore malformed entries when parsing defensively; env validation enforces valid URLs at startup.
    }
  }

  return origins;
}

export function createCorsOptions(clientUrl: string): CorsOptions {
  const allowedOrigins = new Set(parseAllowedOrigins(clientUrl));

  return {
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
  };
}
