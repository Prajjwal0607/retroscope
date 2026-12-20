import type { IncomingMessage, ServerResponse } from 'node:http';
import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const SERVER_ENV_KEYS = ['GEMINI_API_KEY', 'MODEL_PRIMARY', 'MODEL_FALLBACK', 'ALLOWED_ORIGINS'] as const;

/**
 * Serve api/gemini.ts at /api/gemini during `vite` dev, the way Vercel does in production,
 * so the app works locally without `vercel dev`. Server-only env vars stay on the server.
 */
function geminiDevApi(): Plugin {
  return {
    name: 'retroscope-gemini-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/gemini', async (req: IncomingMessage, res: ServerResponse) => {
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const raw = Buffer.concat(chunks).toString('utf8');
          let body: unknown;
          try {
            body = raw ? JSON.parse(raw) : undefined;
          } catch {
            body = raw;
          }

          const vercelRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code;
              return vercelRes;
            },
            json(data: unknown) {
              if (!res.headersSent) res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
              return vercelRes;
            },
          });
          Object.assign(req, { body });

          const mod = (await server.ssrLoadModule('/api/gemini.ts')) as {
            default: (rq: unknown, rs: unknown) => Promise<void>;
          };
          await mod.default(req, vercelRes);
        } catch (err) {
          server.config.logger.error(`[api/gemini] ${err instanceof Error ? err.message : String(err)}`);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
          }
          res.end(JSON.stringify({ error: 'Local AI proxy failed. Check the dev server log.' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Load .env without the VITE_ prefix filter, but copy only server keys into process.env
  // (never exposed to the browser bundle).
  const env = loadEnv(mode, process.cwd(), '');
  for (const key of SERVER_ENV_KEYS) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }

  return {
    plugins: [react(), geminiDevApi()],
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./tests/setup.ts'],
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}', 'api/**/*.ts', 'shared/**/*.ts'],
        exclude: ['src/main.tsx', 'src/vite-env.d.ts'],
      },
    },
  };
});
