import { mkdir, rm, writeFile } from 'node:fs/promises';

import { build } from 'esbuild';

// Writes the BFF in Vercel's Build Output API format (.vercel/output), so Vercel deploys our
// esbuild bundle as is instead of compiling the TypeScript with its own builder.
// https://vercel.com/docs/build-output-api
const output = '.vercel/output';
const functionDir = `${output}/functions/index.func`;

await rm(output, { recursive: true, force: true });
await mkdir(functionDir, { recursive: true });

await build({
  entryPoints: ['src/vercel.ts'],
  outfile: `${functionDir}/index.mjs`,
  // Everything, npm packages included, goes in the bundle: the function folder is all Vercel
  // uploads, there is no node_modules next to it.
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  sourcemap: true,
  // CommonJS packages in an ESM bundle still call require() for Node built-ins.
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
});

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

await writeFile(
  `${functionDir}/.vc-config.json`,
  json({
    runtime: 'nodejs24.x',
    handler: 'index.mjs',
    launcherType: 'Nodejs',
    shouldAddHelpers: false,
  }),
);

// Every path goes to the one function; Fastify does the routing.
await writeFile(
  `${output}/config.json`,
  json({ version: 3, routes: [{ src: '/(.*)', dest: '/index' }] }),
);
