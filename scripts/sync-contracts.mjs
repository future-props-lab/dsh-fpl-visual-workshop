/** Retired facade command: contract generation is owned by the visual application. */
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
const provider=resolve(process.argv.slice(2).find(arg=>arg!=='--')||'../visual-workshop');
execFileSync(process.execPath,[resolve(provider,'scripts/sync-connector-contracts.mjs'),provider],{cwd:provider,stdio:'inherit'});
