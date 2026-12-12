import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildClient } from '../scripts/build-client.mjs';

export async function loadUI(...entries) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const temp = join(root, '.local');
  await mkdir(temp, { recursive: true });
  const directory = await mkdtemp(join(temp, 'client-test-'));
  try {
    const outfile = join(directory, 'client.mjs');
    await buildClient({
      stdin: {
        contents: entries.map(name => 'export * from ' + JSON.stringify('./src/' + name + '.ts')).join(';'),
        resolveDir: root,
      },
      outfile,
      format: 'esm',
    });
    return await import(pathToFileURL(outfile).href);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
