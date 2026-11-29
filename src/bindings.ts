import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
export interface Binding { project_id: string; node_id?: string; tasks: string[]; displayed_outputs?: string[] }
export class Bindings {
  constructor(readonly directory = join(homedir(), 'Library/Application Support/DSH-FPL-Runtime/connectors/visual-bindings')) {}
  file(session: string, identity: string) {
    if (!session) throw new Error('缺少 Harness 会话标识');
    return join(this.directory, createHash('sha256').update(session + '\0' + identity).digest('hex') + '.json');
  }
  async get(session: string, identity: string): Promise<Binding | undefined> {
    try { return JSON.parse(await readFile(this.file(session, identity), 'utf8')); }
    catch (error: any) { if (error.code === 'ENOENT') return undefined; throw error; }
  }
  async set(session: string, identity: string, binding: Binding) {
    await mkdir(this.directory, { recursive: true, mode: 0o700 });
    const target = this.file(session, identity), tmp = target + '.' + randomUUID();
    await writeFile(tmp, JSON.stringify(binding), { mode: 0o600, flag: 'wx' }); await rename(tmp, target);
  }
}
