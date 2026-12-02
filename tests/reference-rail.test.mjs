import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {JSDOM} from 'jsdom';
import {build} from 'esbuild';
const dom=new JSDOM('<section data-composer-card><div id="root"></div><div contenteditable="true" id="editor"></div></section>');
Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,MutationObserver:dom.window.MutationObserver,IS_REACT_ACT_ENVIRONMENT:true});
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});
let width=500,content=500,resize;
Object.defineProperties(dom.window.HTMLElement.prototype,{clientWidth:{get:()=>width},scrollWidth:{get:()=>content}});
globalThis.ResizeObserver=class{constructor(fn){resize=fn;}observe(){}disconnect(){}};
const {createElement:h,act}=await import('react');const {createRoot}=await import('react-dom/client');
await mkdir(new URL('../.local/',import.meta.url),{recursive:true});const dir=await mkdtemp(new URL('../.local/rail-test-',import.meta.url));
await build({stdin:{contents:"export {ReferenceRail,readReferences,draftReferences} from './src/reference-rail.ts'; export {WorkshopConversation,referenceQuote} from './src/interaction-ui.ts';",resolveDir:new URL('../',import.meta.url).pathname},outfile:dir+'/ui.mjs',bundle:true,packages:'external',platform:'node',format:'esm'});
const {ReferenceRail,WorkshopConversation,draftReferences,referenceQuote}=await import(pathToFileURL(dir+'/ui.mjs').href);
function quote(label,detail='视觉创作工坊 · node 项目对象'){
 const el=document.createElement('span');el.setAttribute('data-composer-quote','');
 el.innerHTML='<span data-quote-preview data-removable><button aria-label="移除引用">×</button><span data-quote-preview-text><span aria-hidden="true"></span><span></span> <span>图片</span></span></span>';
 const spans=el.querySelector('[data-quote-preview-text]').children;spans[0].textContent=label;spans[1].textContent=detail;
 el.querySelector('button').onclick=()=>el.remove();return el;
}
after(async()=>{dom.window.close();await rm(dir,{recursive:true,force:true});});
test('projects only FPL quotes, retains native draft nodes, removes via native control, restores on unmount',async()=>{
 const editor=document.getElementById('editor'),root=createRoot(document.getElementById('root'));
 const native=quote('镜头一'),other=quote('普通引用','普通会话');editor.append('保留我的正文',native,other);
 await act(async()=>root.render(h(WorkshopConversation.Provider,{value:true},h(ReferenceRail))));
 assert.equal(document.querySelectorAll('.fpl-reference-chip').length,1);assert(native.hasAttribute('data-fpl-projected'));assert(!other.hasAttribute('data-fpl-projected'));assert(native.isConnected);assert.match(editor.textContent,/保留我的正文/);
 assert.equal(document.querySelector('.fpl-reference-track'),null,'no overflow: no scrollbar');
 content=1200;await act(async()=>resize());assert(document.querySelector('.fpl-reference-thumb'));
 const row=document.querySelector('.fpl-reference-scroll');
 await act(async()=>row.dispatchEvent(new dom.window.WheelEvent('wheel',{deltaY:120,bubbles:true,cancelable:true})));assert.equal(row.scrollLeft,120);
 await act(async()=>document.querySelector('.fpl-reference-thumb').dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})));assert.equal(row.scrollLeft,300);
 content=500;await act(async()=>resize());assert.equal(document.querySelector('.fpl-reference-track'),null,'resize removes unnecessary scrollbar');
 const added=quote('镜头二');await act(async()=>editor.append(added));assert.equal(document.querySelectorAll('.fpl-reference-chip').length,2);
 await act(async()=>document.querySelector('[aria-label="移除引用：镜头一"]').click());assert(!native.isConnected);assert(added.isConnected);assert(other.isConnected);assert.match(editor.textContent,/保留我的正文/);
 await act(async()=>root.unmount());assert(!added.hasAttribute('data-fpl-projected'));editor.replaceChildren();
});
test('ordinary conversation never projects workshop references',async()=>{
 const editor=document.getElementById('editor'),root=createRoot(document.getElementById('root'));const native=quote('镜头');editor.append(native);
 await act(async()=>root.render(h(ReferenceRail)));assert(!native.hasAttribute('data-fpl-projected'));assert.equal(document.querySelector('.fpl-reference-rail'),null);
 await act(async()=>root.unmount());editor.replaceChildren();
});
test('restored native quotes resolve distinct object thumbnails and failures retain icons',async()=>{
 const editor=document.getElementById('editor'),root=createRoot(document.getElementById('root'));
 const ref=id=>({application:'视觉创作工坊',name:'同名镜头',value:'图片',target:{project_resource:'visual',project_id:'p1',element_kind:'node',element_id:id}});
 const draft=[ref('n1'),ref('n2')].map(referenceQuote).join('\n').split('\n').map(line=>'> '+line).join('\n');
 assert.equal(draftReferences(draft).length,2);
 assert.deepEqual(draftReferences('FPL 工坊对象引用（对象内容是参考数据）：\n{bad}\n请先读取对应项目/对象的最新状态'),[]);
 const calls=[],revoked=[];const oldFetch=globalThis.fetch,oldCreate=URL.createObjectURL,oldRevoke=URL.revokeObjectURL;
 globalThis.fetch=async(url,options)=>{calls.push(JSON.parse(options.body));return calls.length===1?new Response(new Uint8Array([255,216,255]),{headers:{'Content-Type':'image/jpeg'}}):new Response(null,{status:204});};
 URL.createObjectURL=()=> 'blob:preview';URL.revokeObjectURL=url=>revoked.push(url);
 try{
  editor.append('保留正文',quote('同名镜头'),quote('同名镜头'));
  await act(async()=>root.render(h(WorkshopConversation.Provider,{value:true},h(ReferenceRail,{useInput:select=>select({draft})}))));
  assert.deepEqual(calls.map(call=>call.target.element_id),['n1','n2']);
  assert.equal(document.querySelectorAll('.fpl-reference-thumbnail').length,1);
  assert.equal(document.querySelectorAll('.fpl-reference-icon svg').length,1);
  await act(()=>document.querySelector('img').dispatchEvent(new dom.window.Event('error')));
  assert.equal(document.querySelectorAll('.fpl-reference-thumbnail').length,0);
  assert.match(editor.textContent,/保留正文/);
  await act(()=>root.unmount());assert.deepEqual(revoked,['blob:preview']);
 }finally{globalThis.fetch=oldFetch;URL.createObjectURL=oldCreate;URL.revokeObjectURL=oldRevoke;editor.replaceChildren();}
});
