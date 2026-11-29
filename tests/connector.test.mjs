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
  if (req.url.endsWith('/media')) return res.end(JSON.stringify({kind:'image'}));
  if (req.url.endsWith('/preview')) {res.setHeader('Content-Type','image/jpeg');return res.end(Buffer.from('fixture-image'));}
  const output = i=>({id:'o'+i,node_id:'n1',version:i,kind:'image',asset_id:'a'+i,inspection_asset_id:null,text:null,source:'uploaded',generation_task_id:null,input_snapshot:[],is_final:false,created_at:'2026-11-27'});
  if(req.url.endsWith('/outputs'))return res.end(JSON.stringify({items:[1,2,3,4,5,6].map(output),total:6}));
  if(/\/outputs\/o[0-9]+$/.test(req.url))return res.end(JSON.stringify(output(Number(req.url.match(/o([0-9]+)$/)[1]))));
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
 const tools=new Map(), cleanups=[],routes=new Map(),events=[];
 const effect=fn=>{const clean=fn();if(clean)cleanups.push(clean);};
 const ctx={tools:{get:n=>tools.get(n),register:spec=>{tools.set(spec.name,spec);return()=>tools.delete(spec.name);}},effect,inject:(keys,fn)=>{if(keys.includes('connection'))fn({effect,connection:{fetch:{register:route=>{routes.set(route.path,route);return()=>routes.delete(route.path);}}}});return {dispose(){}};},attachments:{saveImage:async ({data})=>({id:'attachment-1',mimeType:'image/jpeg',byteLength:data.length})},dshCore:{registerApplication:()=>()=>{}}};
 const options={endpoint,credentialFile,bindingDirectory:join(directory,'bindings')};
 const start=()=>apply(ctx,options);
 const stop=()=>{for(const fn of cleanups.splice(0).reverse())fn();};
 start();
 t.after(async()=>{stop();await new Promise(r=>server.close(r));await rm(directory,{recursive:true,force:true});});
 const call=(name,args={},session='s1')=>tools.get(name).execute(args,{agent:{sessionId:session,session:{append:(type,data)=>events.push({type,data})}},signal:new AbortController().signal});
 const approveCall=async(name,args)=>{
  const before=events.length,pending=call(name,args);
  for(let i=0;!events.slice(before).some(e=>e.type==='fpl-visual/approval-start');i++){if(i>100)throw Error('approval missing');await new Promise(r=>setTimeout(r,5));}
  const event=events.slice(before).find(e=>e.type==='fpl-visual/approval-start');
  const url='http://dsh/api/fpl-visual-approvals?id='+event.data.id+'&session=s1',route=routes.get('/api/fpl-visual-approvals');
  const view=await (await route.fetch(new Request(url))).json();
  const response=await route.fetch(new Request(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'approve',version:view.version,args:view.args})}));
  assert.equal(response.status,200);return pending;
 };
 return {tools,call,approveCall,start,stop,calls,credentialFile,ctx,options,selected:()=>selected};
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
 await f.approveCall('fpl_visual_select_output',args);assert.equal(f.selected(),'o1');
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

test('output reads display media and candidate lists bound their initial previews',async t=>{
 const f=await fixture(t);await f.call('fpl_visual_bind_project',{project_id:'p1'});
 const single=await f.call('fpl_visual_get_output',{path:{project_id:'p1',node_id:'n1',output_id:'o1'}});
 assert.equal(single.visual_workshop.items[0].attachment.id,'attachment-1');
 const list=await f.call('fpl_visual_list_outputs',{path:{project_id:'p1',node_id:'n1'}});
 assert.equal(list.items.length,6);assert.equal(list.visual_workshop.items.length,4);assert.equal(list.visual_workshop.more.length,2);
 const rendered=f.tools.get('fpl_visual_list_outputs').output.render({},list);
 assert.equal(rendered.filter(block=>block.type==='image').length,4);
});
