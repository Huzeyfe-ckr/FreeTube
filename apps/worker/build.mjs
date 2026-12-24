import { build } from 'esbuild';

// Un fichier par point d'entrée, dépendances incluses : l'image finale n'a pas besoin de node_modules.
await build({
  entryPoints: ['src/index.ts', 'src/seed.ts'],
  outdir: 'dist',
  outExtension: { '.js': '.mjs' },
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  sourcemap: true,
  // pino et ses dépendances CommonJS utilisent require() à l'exécution.
  banner: {
    js: "import { createRequire } from 'node:module';const require = createRequire(import.meta.url);",
  },
});
