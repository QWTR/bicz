// Builds dist/Bicz/Bicz.exe: a copy of the Electron runtime with the program
// renamed and Bicz put inside.
//   npm run build
import { cpSync, rmSync, mkdirSync, renameSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
// Electron from this folder's own node_modules, or from a parent project's
const runtime = [join(here, 'node_modules'), join(here, '..', '..', 'node_modules')]
  .map((m) => join(m, 'electron', 'dist'))
  .find((d) => existsSync(join(d, 'electron.exe'))) || '';
const out = join(here, 'dist', 'Bicz');

if (!runtime) throw new Error('No Electron in node_modules: run npm install first.');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(runtime, out, { recursive: true });
renameSync(join(out, 'electron.exe'), join(out, 'Bicz.exe'));
rmSync(join(out, 'resources', 'default_app.asar'), { force: true });

const appDir = join(out, 'resources', 'app');
mkdirSync(appDir, { recursive: true });
for (const f of ['index.js', 'preload.js', 'bicz.html', 'bicz.js']) cpSync(join(here, f), join(appDir, f));
const pkg = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'));
writeFileSync(join(appDir, 'package.json'), JSON.stringify({ name: pkg.name, productName: pkg.productName, version: pkg.version, main: pkg.main }, null, 2));

console.log('Built ' + join(out, 'Bicz.exe'));
