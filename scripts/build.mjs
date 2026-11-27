import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
await mkdir('lib', { recursive: true });
await build({ entryPoints: ['src/index.ts'], outdir: 'lib', bundle: true, platform: 'node', format: 'esm', packages: 'external', target: 'node22' });
for (const file of ['tools.json', 'workflow.md']) await copyFile('src/' + file, 'lib/' + file);
