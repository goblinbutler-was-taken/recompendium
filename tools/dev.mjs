// npm run dev: the UI with hot reload (Vite on :5173), the server and app recompiled on change (tsc --watch), and the
// Electron window restarted whenever the compiled server or app changes. Ctrl+C stops everything.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import electron from 'electron';

const root = fileURLToPath(new URL('../', import.meta.url));
const tsc = path.join(root, 'node_modules', 'typescript', 'bin', 'tsc');
const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const port = process.env.PORT ?? '43170';
const devUrl = 'http://127.0.0.1:5173';
const children = new Set();

function run(cmd, args, opts = {}) {
  const child = spawn(cmd, args, { cwd: root, stdio: 'inherit', ...opts });
  children.add(child);
  child.on('exit', () => children.delete(child));
  return child;
}

function stopAll() {
  for (const c of children) c.kill();
  process.exit(0);
}
process.on('SIGINT', stopAll);
process.on('SIGTERM', stopAll);

// 1. One full compile first, so the app has something to start.
console.log('[dev] compiling server and app…');
if (spawnSync(process.execPath, [tsc, '-p', 'tsconfig.node.json'], { cwd: root, stdio: 'inherit' }).status !== 0) process.exit(1);

// 2. Keep compiling, and serve the UI.
run(process.execPath, [tsc, '-p', 'tsconfig.node.json', '--watch', '--preserveWatchOutput']);
run(process.execPath, [vite], { env: { ...process.env, PORT: port } });

async function waitFor(url) {
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(url);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  throw new Error(`${url} never answered`);
}

// 3. The app window, restarted when dist/server, dist/shared or dist/app change.
let app = null;
let restarting = false;
function startApp() {
  app = run(electron, ['.'], { env: { ...process.env, PORT: port, RECOMPENDIUM_DEV_URL: devUrl } });
  app.on('exit', (code) => {
    if (!restarting && code !== null) {
      console.log('[dev] the app was closed; stopping.');
      stopAll();
    }
  });
}

await waitFor(devUrl);
startApp();

let timer = null;
for (const dir of ['server', 'shared', 'app']) {
  const watched = path.join(root, 'dist', dir);
  fs.watch(watched, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      console.log('[dev] server or app changed; restarting the window…');
      restarting = true;
      app?.once('exit', () => {
        restarting = false;
        startApp();
      });
      app?.kill();
    }, 600);
  });
}
