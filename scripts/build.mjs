import {build} from 'esbuild';
import {mkdir,readFile,writeFile,rename,rm} from 'node:fs/promises';
const metadata=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
async function publish(path,data){const next=Buffer.from(data);try{if((await readFile(path)).equals(next))return;}catch(e){if(e.code!=='ENOENT')throw e;}const temp=path+'.building';await writeFile(temp,next);await rename(temp,path);}
await mkdir('lib',{recursive:true});
const host=await build({entryPoints:['src/index.ts','src/media.ts','src/approvals.ts','src/approval-schema.ts','src/panel.ts','src/bindings.ts'],outdir:'lib',bundle:true,platform:'node',format:'esm',packages:'external',target:'node22',write:false});
const client=await build({entryPoints:['src/ui.ts'],bundle:true,format:'cjs',platform:'browser',target:'es2022',external:['react','react/jsx-runtime'],write:false});
// Publish only complete successful builds; unchanged Host artifacts preserve active approvals on UI-only edits.
for(const file of host.outputFiles)await publish(file.path,file.contents);
// Retire the old duplicated payloads after successfully building the public facade.
for(const file of ['tools.json','workflow.md'])await rm('lib/'+file,{force:true});
await publish('lib/client.js',`window.__ModuleLoader__.load({id:${JSON.stringify(metadata.name)},factory:(require)=>{var module={exports:{}};var exports=module.exports;\n${client.outputFiles[0].text}\nreturn module.exports;}});\n`);
