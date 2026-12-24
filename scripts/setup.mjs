// Prépare un poste de développement : démarre Supabase et écrit .env avec ses clés.
// Peut être relancé sans risque : les valeurs déjà personnalisées sont conservées.
import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const run = (command, args) =>
  spawnSync(command, args, { cwd: root, stdio: 'inherit' }).status === 0;

if (spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) {
  console.error("Docker ne répond pas. Ouvre Docker Desktop, attends qu'il démarre, puis relance.");
  process.exit(1);
}

console.log('Démarrage de Supabase (quelques minutes la première fois)…');
if (!run('pnpm', ['exec', 'supabase', 'start'])) process.exit(1);

const status = JSON.parse(
  execFileSync('pnpm', ['exec', 'supabase', 'status', '-o', 'json'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }),
);

const envFile = new URL('.env', root);
const template = readFileSync(
  existsSync(envFile) ? envFile : new URL('.env.example', root),
  'utf8',
);
const values = {
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
  SUPABASE_SECRET_KEY: status.SECRET_KEY,
  VIEWER_HASH_SALT: randomBytes(24).toString('hex'),
};
const output = template.replace(/^([A-Z_]+)=$/gm, (line, name) =>
  values[name] ? `${name}=${values[name]}` : line,
);
writeFileSync(envFile, output, { mode: 0o600 });

console.log(`
Supabase est prêt et .env est à jour.
  Studio  → http://localhost:54323
  E-mails → http://localhost:54324
`);
