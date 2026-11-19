// The server on its own, without the app window: for `npm run dev:server` (UI through Vite on :5173) and debugging.
// The app (src/app/main.ts) runs the same server in-process; both use the same data folder.
import { buildApp } from './app.js';
import * as where from './locations.js';

const port = Number(process.env.PORT ?? 43170);
const app = await buildApp({
  catalogFile: where.catalogFile(),
  dataDir: where.dataDir(),
  webDir: where.webDir(),
  port,
  gamesDirOverride: where.gamesDirOverride(),
  scheduleAutoUpdate: true,
  devServer: true,
});

try {
  await app.listen({ host: '127.0.0.1', port });
  console.log(`Recompendium server at http://127.0.0.1:${port} (data: ${where.dataDir()})`);
} catch (e) {
  if ((e as NodeJS.ErrnoException).code === 'EADDRINUSE') {
    console.error(`Port ${port} is in use: Recompendium (or another dev server) is probably running already. Set PORT to use another one.`);
    process.exit(1);
  }
  throw e;
}
