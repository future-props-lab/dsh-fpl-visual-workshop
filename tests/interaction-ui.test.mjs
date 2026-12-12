import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {loadUI} from './load-ui.mjs';
const dom=new JSDOM('<div id="root"></div>',{url:'http://dsh/'});
Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true});
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});
const {createElement:h,act}=await import('react');const {createRoot}=await import('react-dom/client');
const {ApplicationPicker,WorkshopConversation}=await loadUI('interaction-ui');
after(()=>dom.window.close());
test('selection becomes a removable native quote, preserving the existing draft and requiring explicit send',async()=>{
 const root=createRoot(document.getElementById('root'));const quotes=[];let persisted=0,allow=false;
 const reference={name:'镜头一',value:'图像',target:{project_resource:'visual',project_id:'p1',element_kind:'node',element_id:'n1',unsaved:true}};
 globalThis.fetch=async()=>Response.json({id:'ticket',status:'completed',reference});
 await act(()=>root.render(h(WorkshopConversation.Provider,{value:true},h(ApplicationPicker,{inputActions:{insertQuote:(...args)=>{if(!allow)return false;quotes.push(args);return true;},persistDraft:()=>persisted++}}))));
 await act(async()=>document.querySelector('button').click());
 assert.match(document.body.textContent,/加入已选对象/);assert.equal(quotes.length,0);
 allow=true;await act(()=>document.querySelector('button').click());
 assert.equal(quotes.length,1);assert.match(quotes[0][0],/"element_id": "n1"/);assert.equal(quotes[0][1].label,'镜头一');assert.equal(persisted,1);
 await act(()=>root.unmount());
});
test('unmount cancels pending selection rather than inserting into a different session',async()=>{
 const root=createRoot(document.getElementById('root'));const calls=[];
 globalThis.fetch=async(url,init)=>{calls.push(String(url));return Response.json({id:'ticket',status:'ready'});};
 await act(()=>root.render(h(WorkshopConversation.Provider,{value:true},h(ApplicationPicker,{inputActions:{insertQuote:()=>assert.fail('must not insert after leaving session')}}))));
 await act(async()=>document.querySelector('button').click());
 await act(()=>root.unmount());assert(calls.some(url=>url.endsWith('interaction-cancel')));
});
