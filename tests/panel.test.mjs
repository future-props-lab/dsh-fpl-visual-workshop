import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Preferences,installPanelTransport,referencePreview} from '../lib/panel.js';
test('preferences survive reload and reject concurrent stale writes',async()=>{const dir=await mkdtemp(join(tmpdir(),'fpl-prefs-'));try{const a=new Preferences(dir);assert.equal((await a.read('owner')).revision,0);const first=await a.save('owner',{revision:0,image:'image-a'});assert.equal(first.revision,1);assert.equal((await new Preferences(dir).read('owner')).image,'image-a');await assert.rejects(a.save('owner',{revision:0,image:'old'}),/配置已更新/);assert.equal((await a.read('other')).image,'');}finally{await rm(dir,{recursive:true,force:true});}});
test('panel accepts only matching model kinds and keeps transport reads free of credentials',async()=>{const dir=await mkdtemp(join(tmpdir(),'fpl-panel-'));try{let handler;const ctx={inject(_deps,fn){fn({effect:fn=>fn(),connection:{fetch:{register(spec){handler=spec.fetch;return()=>{};}}}});return{dispose(){}};},effect(){}};const client={endpoint:new URL('http://127.0.0.1:9360'),credentials:async()=>({identity:'owner',token:'must-not-leak'}),request:async(_m,path)=>path.endsWith('generation-options')?{models:[{id:'im',kind:'image',label:'Image'}]}:{items:[]}};installPanelTransport(ctx,client,new Preferences(dir));const status=await handler(new Request('http://localhost/api/fpl-workshops?action=status'));assert.equal(status.status,200);assert(!JSON.stringify(await status.json()).includes('must-not-leak'));const post=body=>handler(new Request('http://localhost/api/fpl-workshops?action=preferences',{method:'POST',body:JSON.stringify(body)}));assert.equal((await post({revision:0,video:'im'})).status,409);assert.equal((await post({revision:0,image:'im'})).status,200);assert.equal((await post({revision:0,image:''})).status,409);}finally{await rm(dir,{recursive:true,force:true});}});

test('interaction proxy uses authenticated application API and rejects forged request paths',async()=>{
 let handler;const calls=[];
 const ctx={inject(_deps,fn){fn({effect:fn=>fn(),connection:{fetch:{register(spec){handler=spec.fetch;return()=>{};}}}});return{dispose(){}};},effect(){}};
 installPanelTransport(ctx,{credentials:async()=>({identity:'owner'}),request:async(...args)=>{calls.push(args);return{status:'queued'};}},new Preferences('/unused'));
 const post=(action,body)=>handler(new Request('http://localhost/api/fpl-workshops?action='+action,{method:'POST',body:JSON.stringify(body)}));
 assert.equal((await post('interaction-create',{kind:'wake',project_id:'project-1',token:'not-forwarded'})).status,200);
 assert.deepEqual(calls[0].slice(0,3),['POST','/v1/visual-workshop/interaction',{body:{kind:'wake',project_id:'project-1'}}]);
 assert.equal((await post('interaction-status',{id:'../secret'})).status,409);assert.equal(calls.length,1);
});
test('reference previews use selected outputs, fall back to latest output and never fetch arbitrary URLs',async()=>{
 const calls=[];let node={id:'n1',kind:'video',final_output_id:'final'};
 const client={request:async(_method,path)=>{
  calls.push(path);
  if(path.endsWith('/preview'))throw Object.assign(Error('not found'),{code:'operation_not_found'});
  if(path.endsWith('/canvas'))return {nodes:[node]};
  return {items:[{id:'older',node_id:'n1',kind:'video',version:1},{id:'latest',node_id:'n1',kind:'video',version:2}]};
 },media:{preview:async path=>{calls.push(path);return new Uint8Array([255,216]);}}};
 const target={project_resource:'visual',project_id:'p1',element_kind:'node',element_id:'n1',thumbnail:'https://untrusted.test/'};
 const signal=new AbortController().signal;
 await referencePreview(client,target,signal);assert.deepEqual(calls.at(-1),{project_id:'p1',node_id:'n1',output_id:'final'});
 node.final_output_id=null;await referencePreview(client,target,signal);assert.equal(calls.at(-1).output_id,'latest');
 const requests=[];await referencePreview({...client,request:async(...args)=>{requests.push(args);return new Uint8Array([255,216]);}},target,signal);
 assert.equal(requests[0][1],'/v1/visual-workshop/projects/{project_id}/nodes/{node_id}/preview');assert.equal(requests[0][4],true);
 node.kind='text';assert.equal(await referencePreview(client,target,signal),null);
 const count=calls.length;assert.equal(await referencePreview(client,{...target,element_id:'../private'},signal),null);assert.equal(calls.length,count);
 await assert.rejects(referencePreview({...client,request:async()=>{throw Error('forbidden');}},target,signal),/forbidden/);
});
