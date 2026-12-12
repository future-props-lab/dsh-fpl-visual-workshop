import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

test('the compatibility client registers once and uses the host React runtime', async () => {
  const registrations = [];
  const window = { __ModuleLoader__: { load: entry => registrations.push(entry) } };
  const script = await readFile(new URL('../lib/client.js', import.meta.url), 'utf8');
  runInNewContext(script, { window });
  assert.deepEqual(registrations.map(entry => entry.id), ['@dsh-plugin-fpl/dsh-fpl']);
  const hostRequire = createRequire(import.meta.url);
  const imports = new Set();
  const client = registrations[0].factory(name => {
    assert.ok(['react', 'react/jsx-runtime'].includes(name), name);
    imports.add(name);
    return hostRequire(name);
  });
  assert.ok(imports.has('react'));
  assert.equal(typeof client.apply, 'function');
  assert.equal(typeof client.WorkCard, 'function');
});
