import type { IncomingMessage, ServerResponse } from 'node:http';

import { createServer } from './createServer';

// Vercel entrypoint. scripts/buildVercel.ts bundles it with esbuild, so Vercel never compiles
// our TypeScript itself (its builder ignores our tsconfig and compiles without strict).
// The app is built once per instance and reused by every request the instance serves.
const { app } = createServer();
const ready = app.ready();

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  await ready;
  app.server.emit('request', request, response);
}
