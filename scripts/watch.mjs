/** Poll source fingerprints; rebuild only after changes. Desktop owns hot reload. */
import {readdir,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
let running=false,queued=false,previous='',checking=false;
async function fingerprint(dir){const hash=createHash('sha256');for(const entry of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){hash.update(entry.name);hash.update(entry.isDirectory()?await fingerprint(dir+'/'+entry.name):await readFile(dir+'/'+entry.name));}return hash.digest('hex');}
function build(){if(running){queued=true;return;}running=true;const child=spawn(process.execPath,['scripts/build.mjs'],{stdio:'inherit'});child.on('exit',code=>{running=false;console.log(new Date().toISOString(),code===0?'FPL build updated':'FPL build failed');if(queued){queued=false;build();}});}
async function check(){if(checking)return;checking=true;try{const next=(await fingerprint('src'))+(await fingerprint('scripts'))+(await readFile('package.json','utf8'));if(next!==previous){previous=next;build();}}catch(error){console.error(error.message);}finally{checking=false;}}
void check();const timer=setInterval(check,500);
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{clearInterval(timer);process.exit();});
