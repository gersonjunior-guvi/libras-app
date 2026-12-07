import { createServer } from './createServer';

// Local entrypoint (pnpm dev / pnpm start). On Vercel the app runs through vercel.ts instead.
const { app, env } = createServer();

// SIGINT/SIGTERM before the process stops; closing lets in-flight requests finish.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close());
}

try {
  // 0.0.0.0, not localhost: accepts connections from outside the machine or container.
  await app.listen({ host: '0.0.0.0', port: env.PORT });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
