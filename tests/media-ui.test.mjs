import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {JSDOM} from 'jsdom';
import {build} from 'esbuild';

const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'http://dsh/'});
Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true});
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});
const {createElement:h,act}=await import('react');
const {createRoot}=await import('react-dom/client');
await mkdir(new URL('../.local/',import.meta.url),{recursive:true});
const directory=await mkdtemp(new URL('../.local/media-ui-test-',import.meta.url));
await build({entryPoints:[new URL('../src/ui.ts',import.meta.url).pathname],outfile:directory+'/ui.mjs',bundle:true,packages:'external',platform:'node',format:'esm'});
const {WorkCard}=await import(pathToFileURL(directory+'/ui.mjs').href);
after(async()=>{dom.window.close();await rm(directory,{recursive:true,force:true});});
const video={project_id:'p1',node_id:'n1',output_id:'o1',kind:'video',attachment:{id:'poster1'},open_url:'http://workshop/canvas'};
async function mount(items,fetcher=async()=>Response.json({url:'/video-ticket'})) {
 globalThis.fetch=fetcher;
 const root=createRoot(document.getElementById('root')),gallery=[];
 const props={sessionId:'s1',resolveImage:async(_session,attachment)=>'/attachment/'+attachment.id,
  renderFactorySlot:(name,props)=>{gallery.push({name,props});return h('img',{src:'/official-image',alt:'官方图片预览'});}};
 const render=async next=>act(async()=>root.render(h(WorkCard,{...props,node:{data:{title:'输出预览',items:next}}})));
 await render(items);return {gallery,render,unmount:()=>act(()=>root.unmount())};
}
test('video attachment is one player poster, never a second image gallery',async()=>{
 const f=await mount([video]);
 assert.equal(document.querySelectorAll('video').length,1);
 assert.equal(document.querySelectorAll('img').length,0);assert.equal(f.gallery.length,0);
 const player=document.querySelector('video');assert.equal(player.getAttribute('poster'),'/attachment/poster1');
 assert.equal(player.getAttribute('src'),'/video-ticket');assert.equal(player.autoplay,false);assert.equal(player.preload,'metadata');
 assert(!document.body.textContent.includes('重新载入视频'));await f.unmount();
});
test('images retain the official gallery while videos use their own poster',async()=>{
 const f=await mount([{...video,kind:'image',output_id:'image1'},video]);
 assert.equal(f.gallery.length,1);assert.equal(f.gallery[0].name,'conversation.images.content');
 assert.equal(document.querySelectorAll('img').length,1);assert.equal(document.querySelectorAll('video').length,1);
 await f.unmount();
});
test('ticket failure leaves one player and a working retry action',async()=>{
 let calls=0;const f=await mount([video],async()=>++calls===1?new Response('',{status:503}):Response.json({url:'/renewed'}));
 assert(document.querySelector('[role=alert]'));
 await act(async()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='重新载入视频').click());
 assert.equal(document.querySelector('video').getAttribute('src'),'/renewed');assert.equal(document.querySelectorAll('video').length,1);
 assert.equal(document.querySelector('[role=alert]'),null);await f.unmount();
});
test('changing output aborts the old ticket and ignores its late response',async()=>{
 let finish,firstSignal;
 const f=await mount([video],async(url,options)=>{
  if(url.includes('output=o1')){firstSignal=options.signal;return new Promise(resolve=>finish=resolve);}
  return Response.json({url:'/new-output'});
 });
 await f.render([{...video,output_id:'o2'}]);assert.equal(firstSignal.aborted,true);
 await act(async()=>finish(Response.json({url:'/stale-output'})));
 assert.equal(document.querySelector('video').getAttribute('src'),'/new-output');await f.unmount();
});
