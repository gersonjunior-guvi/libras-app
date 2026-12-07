import { buildApp } from './app';
import { createContainer } from './container';
import { createDatabase } from './shared/infrastructure/db/client';
import { loadEnv } from './shared/infrastructure/env';

// Shared by the local server (main.ts) and the Vercel function (vercel.ts), so both run the
// same app with the same environment checks.
export function createServer() {
  const env = loadEnv();
  // No connection is opened until the first query.
  const database = createDatabase(env.DATABASE_URL);
  const container = createContainer(database.db, {
    supabaseUrl: env.SUPABASE_URL,
    supabaseSecretKey: env.SUPABASE_SECRET_KEY,
  });
  const app = buildApp(container, {
    logger: { level: env.NODE_ENV === 'production' ? 'info' : 'debug' },
  });
  app.addHook('onClose', () => database.close());
  return { app, env };
}
