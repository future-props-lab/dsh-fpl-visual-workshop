import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
await mkdir('lib', { recursive: true });
await build({ entryPoints: ['src/index.ts','src/media.ts','src/approvals.ts','src/approval-schema.ts'], outdir: 'lib', bundle: true, platform: 'node', format: 'esm', packages: 'external', target: 'node22' });
for (const file of ['tools.json', 'workflow.md']) await copyFile('src/' + file, 'lib/' + file);

const client = await build({entryPoints:['src/ui.ts'],bundle:true,format:'cjs',platform:'browser',target:'es2022',external:['react','react/jsx-runtime'],write:false});
const {writeFile} = await import('node:fs/promises');
await writeFile('lib/client.js',`window.__ModuleLoader__.load({id:"@dsh-plugin-fpl/dsh-fpl-visual-workshop",factory:(require)=>{var module={exports:{}};var exports=module.exports;\n${client.outputFiles[0].text}\nreturn module.exports;}});\n`);
