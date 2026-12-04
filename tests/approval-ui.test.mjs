import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {JSDOM} from 'jsdom';
import {build} from 'esbuild';
import {editorSchema,resolveSchema} from '../lib/approval-schema.js';

const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'http://dsh/'});
Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true});
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});
const {createElement:h,act}=await import('react');
const {createRoot}=await import('react-dom/client');
await mkdir(new URL('../.local/',import.meta.url),{recursive:true});
const directory=await mkdtemp(new URL('../.local/ui-test-',import.meta.url));
await build({entryPoints:[new URL('../src/approval-ui.ts',import.meta.url).pathname],outfile:directory+'/ui.mjs',bundle:true,packages:'external',platform:'node',format:'esm'});
const {ApprovalCard,SchemaField}=await import(pathToFileURL(directory+'/ui.mjs').href);
after(async()=>{dom.window.close();await rm(directory,{recursive:true,force:true});});
const specs=JSON.parse(await readFile(new URL(import.meta.resolve('@dsh-plugin-fpl/dsh-visual-workshop/enhanced/tools.json')),'utf8'));
const spec=specs.find(s=>s.name==='fpl_visual_edit_canvas'),canvasSchema=specs.find(s=>s.name==='fpl_visual_get_canvas').outputSchema;
function proposal() {
 const args={path:{project_id:'p1'},body:{expected_revision:1,request_id:'r1',operations:[{action:'insert',entity:'node',id:'n1',value:{id:'n1',kind:'image',title:'森林远景',position:{x:0,y:0},generation_draft:{prompt:'清晨森林'}}}]}};
 return {id:'approval1',title:'新增画布节点',version:1,status:'pending',tool:spec.name,args,schema:editorSchema(spec,args,{nodes:[],edges:[]},canvasSchema),summary:[],targets:[],affectedEdges:[],note:'仅保存画布变更，不启动生成。'};
}
async function mount(view,reply) {
 const posts=[];globalThis.fetch=async(_url,init)=>{
  if(!init)return Response.json(view);
  const body=JSON.parse(init.body);posts.push(body);return reply?reply(body,posts.length):Response.json({...view,status:body.action==='reject'?'rejected':'executing',args:body.args});
 };
 const root=createRoot(document.getElementById('root'));
 await act(async()=>{root.render(h(ApprovalCard,{node:{data:{id:view.id,title:view.title,status:'pending',version:1}},sessionId:'s1'}));});
 return {posts,root,unmount:()=>act(()=>root.unmount())};
}
function labelled(text) {const label=[...document.querySelectorAll('label')].find(e=>e.textContent===text);return label?.htmlFor?document.getElementById(label.htmlFor):null;}
async function edit(input,value) {await act(async()=>{Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(input,value);input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));});}
async function submit(){await act(async()=>document.querySelector('form').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true})));}
test('card renders editable node type and submits the user-edited title',async()=>{
 const f=await mount(proposal());
 assert(document.body.textContent.includes('尚未执行'));
 const types=document.querySelector('select[aria-label="类型"]');
 assert.deepEqual([...types.options].map(o=>o.value),['text','image','video','audio']);
 await edit(labelled('名称'),'用户修改的森林');await submit();
 assert.equal(f.posts[0].args.body.operations[0].value.title,'用户修改的森林');
 assert.equal(f.posts[0].action,'approve');assert(!document.querySelector('button[type=submit]'));
 await f.unmount();
});
test('reject uses the rejection action and removes approval controls',async()=>{
 const f=await mount(proposal());
 await act(async()=>[...document.querySelectorAll('button')].find(e=>e.textContent==='拒绝').click());
 assert.equal(f.posts[0].action,'reject');assert(document.body.textContent.includes('已拒绝'));await f.unmount();
});
test('conflict keeps edited fields and sends the new version on reconfirmation',async()=>{
 const view=proposal();const f=await mount(view,(body,count)=>Response.json({...view,args:body.args,version:2,status:count===1?'pending':'executing',message:count===1?'工坊内容已变化，请再次确认':''},{status:count===1?409:200}));
 await edit(labelled('名称'),'保留的编辑');await submit();
 assert.equal(labelled('名称').value,'保留的编辑');assert(document.querySelector('[role=alert]').textContent.includes('再次确认'));
 await submit();assert.equal(f.posts[1].version,2);await f.unmount();
});
test('synced new node kind renders its required field without a dedicated editor',async()=>{
 const extended=structuredClone(canvasSchema),doc=resolveSchema(extended,extended);
 extended.$defs.FutureNode={type:'object',properties:{kind:{const:'spatial'},title:{type:'string'},depth:{title:'景深',type:'number',minimum:0}},required:['kind','title','depth']};
 doc.properties.nodes.items.oneOf.push({$ref:'#/$defs/FutureNode'});
 const view=proposal();view.schema=editorSchema(spec,view.args,{nodes:[]},extended);
 const f=await mount(view),select=document.querySelector('select[aria-label="类型"]');
 await act(async()=>{select.value='spatial';select.dispatchEvent(new dom.window.Event('change',{bubbles:true}));});
 assert.equal(labelled('景深').type,'number');assert.equal(labelled('名称').value,'森林远景');
 await submit();assert.equal(f.posts[0].args.body.operations[0].value.kind,'spatial');await f.unmount();
});
test('switching a node type preserves its operation ID even when value omitted it',async()=>{
 const view=proposal();delete view.args.body.operations[0].value.id;
 const f=await mount(view),select=document.querySelector('select[aria-label="类型"]');
 await act(async()=>{select.value='video';select.dispatchEvent(new dom.window.Event('change',{bubbles:true}));});
 await submit();assert.equal(f.posts[0].args.body.operations[0].value.id,'n1');await f.unmount();
});
