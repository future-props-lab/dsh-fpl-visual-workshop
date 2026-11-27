import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile, rm, chmod } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apply } from '../lib/index.js';

async function fixture(t) {
 const directory = await mkdtemp(join(tmpdir(),'visual-connector-'));
 const project = {id:'p1',title:'Test',kind:'canvas',status:'draft',revision:0,created_at:'2026-11-27',updated_at:'2026-11-27'};
 let revision = 0, selected;
 const canvas = () => ({project_id:'p1',nodes:[],edges:[],revision,updated_at:'2026-11-27'});
 const calls = [];
 const server = createServer(async (req,res) => {
  calls.push([req.method, req.url]); res.setHeader('Content-Type','application/json');
  if (req.headers.authorization !== 'Bearer test-token') {res.writeHead(401).end('{}');return;}
  if (req.url === '/v1/visual-workshop/projects') return res.end(JSON.stringify({items:[project]}));
  if (req.url === '/v1/visual-workshop/projects/p1') return res.end(JSON.stringify(project));
  if (req.url.endsWith('/canvas')) return res.end(JSON.stringify(canvas()));
  if (req.url.endsWith('/preview')) {res.setHeader('Content-Type','image/jpeg');return res.end(Buffer.from('fixture-image'));}
  if (req.url.endsWith('/final-output')) {
   let body='';for await(const chunk of req) body+=chunk;
   const args=JSON.parse(body);
   if(args.expected_revision!==revision){res.writeHead(409).end(JSON.stringify({detail:{code:'revision_conflict',message:'版本冲突'}}));return;}
   selected=args.output_id;revision++;return res.end(JSON.stringify(canvas()));
  }
  res.writeHead(404).end('{}');
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const endpoint='http://127.0.0.1:'+server.address().port;
 const credentialFile=join(directory,'plugin.json');
 await writeFile(credentialFile,JSON.stringify({endpoint,token:'test-token'}),{mode:0o600});
 const tools=new Map(), cleanups=[];
 const ctx={tools:{get:n=>tools.get(n),register:spec=>{tools.set(spec.name,spec);return()=>tools.delete(spec.name);}},effect:fn=>{const clean=fn();if(clean)cleanups.push(clean);},inject:()=>({dispose(){}}),attachments:{saveImage:async ({data})=>({id:'attachment-1',mimeType:'image/jpeg',byteLength:data.length})},dshCore:{registerApplication:()=>()=>{}}};
 const options={endpoint,credentialFile,bindingDirectory:join(directory,'bindings')};
 const start=()=>apply(ctx,options);
 const stop=()=>{for(const fn of cleanups.splice(0).reverse())fn();};
 start();
 t.after(async()=>{stop();await new Promise(r=>server.close(r));await rm(directory,{recursive:true,force:true});});
 const call=(name,args={},session='s1')=>tools.get(name).execute(args,{agent:{sessionId:session},signal:new AbortController().signal});
 return {tools,call,start,stop,calls,credentialFile,ctx,options,selected:()=>selected};
}
test('session binding, preview projection, selection CAS and durable recovery',async t=>{
 const f=await fixture(t);
 assert.equal((await f.call('fpl_visual_list_projects')).items[0].id,'p1');
 await assert.rejects(()=>f.call('fpl_visual_get_canvas',{path:{project_id:'p1'}}),/绑定/);
 await f.call('fpl_visual_bind_project',{project_id:'p1'});
 await assert.rejects(()=>f.call('fpl_visual_binding',{},'s2'),/绑定/);
 const value=await f.call('fpl_visual_preview_output',{node_id:'n1',output_id:'o1'});
 const preview=f.tools.get('fpl_visual_preview_output');
 assert.equal(preview.presentResult({}, {meta:value}).content[0].type,'image');
 const args={path:{project_id:'p1',node_id:'n1'},body:{output_id:'o1',expected_revision:0}};
 await f.call('fpl_visual_select_output',args);assert.equal(f.selected(),'o1');
 await assert.rejects(()=>f.call('fpl_visual_select_output',args),/版本冲突/);
 f.stop();f.start();assert.equal((await f.call('fpl_visual_binding')).project_id,'p1');
 await assert.rejects(()=>f.call('fpl_visual_get_canvas',{path:{project_id:'p2'}}),/绑定不符/);
 assert(!f.calls.some(([method])=>method==='DELETE'));
});
test('rejects duplicate tools, insecure credentials and nonloopback endpoints',async t=>{
 const f=await fixture(t);
 assert.throws(()=>apply(f.ctx,f.options),/旧连接器/);
 await chmod(f.credentialFile,0o644);
 await assert.rejects(()=>f.call('fpl_visual_list_projects'),/仅所有者/);
 assert.throws(()=>apply(f.ctx,{endpoint:'https://example.com'}),/127.0.0.1/);
});
test('private connection locator supports desktop ports without Core integration',async t=>{
 const f=await fixture(t);f.stop();
 const connectionFile=f.credentialFile+'.locator';
 await writeFile(connectionFile,JSON.stringify({endpoint:f.options.endpoint,credentialFile:f.credentialFile}),{mode:0o600});
 apply({...f.ctx,dshCore:undefined},{connectionFile,bindingDirectory:f.options.bindingDirectory});
 assert.equal((await f.call('fpl_visual_list_projects')).items[0].id,'p1');
 f.stop();await chmod(connectionFile,0o644);
 assert.throws(()=>apply(f.ctx,{connectionFile}),/仅所有者/);
});
