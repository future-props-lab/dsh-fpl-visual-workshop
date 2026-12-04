import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {MutationApprovals} from '../lib/approvals.js';
import {editorSchema,resolveSchema,variantsOf} from '../lib/approval-schema.js';
const specs=JSON.parse(await readFile(new URL(import.meta.resolve('@dsh-plugin-fpl/dsh-visual-workshop/enhanced/tools.json')),'utf8'));
const canvasSchema=specs.find(s=>s.name==='fpl_visual_get_canvas').outputSchema;
const spec=specs.find(s=>s.name==='fpl_visual_edit_canvas');
const args=()=>({path:{project_id:'p1'},body:{expected_revision:1,request_id:'agent-key',operations:[{action:'insert',entity:'node',id:'n1',value:{id:'n1',kind:'text',title:'Initial',position:{x:0,y:0},text:'Hello'}}]}});
async function setup(t,tool=spec,input=args()) {
 let route,identity='owner',revision=1,binding={project_id:'p1'};
 const cleanups=[],events=[],writes=[];
 const effect=fn=>{const off=fn();if(off)cleanups.push(off);};
 const ctx={effect,inject:(_,fn)=>{fn({effect,connection:{fetch:{register:r=>{route=r;return()=>{};}}}});return {dispose(){}};}};
 const client={credentials:async()=>({identity}),request:async()=>({project_id:'p1',nodes:[],edges:[],revision})};
 const gate=new MutationApprovals(ctx,client,{get:async()=>binding},canvasSchema);
 const controller=new AbortController();
 const exec={callId:'call1',agent:{sessionId:'s1',session:{append:(type,data)=>events.push({type,data})}},signal:controller.signal};
 const pending=gate.run(tool,input,exec,async approved=>{writes.push(approved);return {ok:true};});
 // Observe rejection immediately, including abort/disposal tests.
 const settled=pending.then(value=>({value}),error=>({error}));
 for(let i=0;!events.length;i++){if(i>50)throw Error('no card');await new Promise(r=>setTimeout(r,1));}
 const id=events[0].data.id;
 const request=(body,session='s1',headers={})=>route.fetch(new Request(`http://dsh/api/fpl-visual-approvals?id=${id}&session=${session}`,body?{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)}:{}));
 const view=async()=>await (await request()).json();
 const decide=async(action='approve',changes={})=>{const current=await view();return request({action,version:current.version,args:current.args,...changes});};
 t.after(()=>{controller.abort();for(const off of cleanups.reverse())off();});
 return {pending,settled,events,writes,request,view,decide,controller,dispose:()=>cleanups.forEach(fn=>fn()),setRevision:v=>revision=v,setIdentity:v=>identity=v,setBinding:v=>binding=v};
}
test('holds writes until explicit approval and executes edited parameters exactly once',async t=>{
 const f=await setup(t);assert.equal(f.writes.length,0);
 const v=await f.view();assert.equal(v.status,'pending');assert.notEqual(v.args.body.request_id,'agent-key');
 v.args.body.operations[0].value.title='Edited by user';
 assert.equal((await f.decide('approve',{args:v.args})).status,200);
 assert.deepEqual(await f.settled,{value:{ok:true}});
 assert.equal(f.writes[0].body.operations[0].value.title,'Edited by user');
 assert.equal((await f.decide()).status,409);assert.equal(f.writes.length,1);
 assert.equal(f.events.at(-1).data.status,'completed');
});
test('rejection, abort and plugin disposal never write',async t=>{
 for(const action of ['reject','abort','dispose']) {
  const f=await setup(t);
  if(action==='reject')await f.decide('reject');else if(action==='abort')f.controller.abort();else f.dispose();
  assert((await f.settled).error);assert.equal(f.writes.length,0);
 }
});
test('validates edited values and prevents session, origin, credential and scope substitution',async t=>{
 const f=await setup(t),v=await f.view();
 assert.equal((await f.request(null,'s2')).status,403);
 assert.equal((await f.request({action:'approve',version:v.version,args:v.args},'s1',{origin:'https://evil.example'})).status,403);
 v.args.path.project_id='p2';assert.equal((await f.decide('approve',{args:v.args})).status,403);
 v.args.path.project_id='p1';v.args.body.operations[0].value.title='';
 assert.equal((await f.decide('approve',{args:v.args})).status,400);
 v.args.body.operations[0].value.title='valid';v.args.body.operations[0].id='different';
 assert.equal((await f.decide('approve',{args:v.args})).status,403);
 f.setIdentity('other');assert.equal((await f.decide()).status,403);assert.equal(f.writes.length,0);
});
test('revision conflict keeps edits and requires a second confirmation',async t=>{
 const f=await setup(t),v=await f.view();v.args.body.operations[0].value.title='Preserve this';
 f.setRevision(2);
 const response=await f.decide('approve',{args:v.args});assert.equal(response.status,409);
 const revised=await response.json();assert.equal(revised.args.body.operations[0].value.title,'Preserve this');
 assert.equal(revised.args.body.expected_revision,2);assert.equal(f.writes.length,0);
 assert.equal((await f.request({action:'approve',version:v.version,args:v.args})).status,409);
 assert.equal((await f.decide()).status,200);await f.settled;assert.equal(f.writes[0].body.expected_revision,2);
});
test('rebound projects fail closed, and concurrent clicks produce one write',async t=>{
 const f=await setup(t);f.setBinding({project_id:'p2'});assert.equal((await f.decide()).status,403);
 f.setBinding({project_id:'p1'});
 const v=await f.view(),body={action:'approve',version:v.version,args:v.args};
 const responses=await Promise.all([f.request(body),f.request(body)]);
 assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);await f.settled;assert.equal(f.writes.length,1);
});
test('missing client transport fails closed instead of silently allowing a mutation',async()=>{
 const gate=new MutationApprovals({inject:()=>({dispose(){}}),effect:()=>{}},{},{},canvasSchema);
 await assert.rejects(()=>gate.run(spec,args(),{agent:{},signal:new AbortController().signal},async()=>assert.fail('write')),/审批界面不可用/);
});
test('every current mutation can be rejected through the same gate',async t=>{
 for(const tool of specs.filter(s=>s.method!=='GET')) {
  const input=tool.name==='fpl_visual_create_project'?{body:{title:'New',kind:'canvas'}}:
    tool.name==='fpl_visual_cancel_task'?{path:{task_id:'t1'},body:{expected_revision:1}}:args();
  const f=await setup(t,tool,input);assert.equal((await f.decide('reject')).status,200);
  assert((await f.settled).error);assert.equal(f.writes.length,0);
 }
});
test('new node kinds and fields are discovered from a synced provider contract',()=>{
 const extended=structuredClone(canvasSchema),doc=resolveSchema(extended,extended);
 extended.$defs.FutureNode={type:'object',properties:{kind:{const:'spatial'},title:{type:'string'},depth:{type:'number',minimum:0}},required:['kind','title','depth']};
 doc.properties.nodes.items.oneOf.push({$ref:'#/$defs/FutureNode'});
 const schema=editorSchema(spec,args(),{nodes:[]},extended);
 const value=schema.properties.body.properties.operations.prefixItems[0].properties.value;
 const variants=variantsOf(value,schema);
 assert(variants.some(v=>v.properties.kind.const==='spatial' && v.properties.depth.minimum===0));
});
