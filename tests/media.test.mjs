import test from 'node:test';
import assert from 'node:assert/strict';
import {installMedia} from '../lib/media.js';
test('authenticated media tickets bind session/output, forward Range and reject changed targets',async()=>{
 let route,disposed=false;const cleanup=[];
 const ctx={inject:(_keys,fn)=>{fn({effect:fn=>cleanup.push(fn()),connection:{fetch:{register:r=>{route=r;return()=>{disposed=true;};}}}});return{dispose(){cleanup.forEach(fn=>fn());}};},effect:fn=>fn()};
 const requests=[];
 installMedia(ctx,{credentials:async()=>({identity:'owner'}),request:async()=>({kind:'video'}),content:async(path,signal,range)=>{requests.push({path,range});return new Response('sample',{status:206,headers:{'Content-Type':'video/mp4','Content-Range':'bytes 0-5/10'}});}}, {get:async(session)=>session==='s1'?{project_id:'p1'}:undefined});
 const base='http://dsh/api/fpl-visual-media?session=s1&project=p1&node=n1&output=o1';
 const invoke=(url,headers)=>route.fetch(new Request(url,{headers}));
 assert.equal((await invoke(base)).status,403);
 assert.equal((await invoke(base.replace('session=s1','session=s2')+'&action=ticket')).status,403);
 assert.equal((await invoke(base.replace('project=p1','project=p2')+'&action=ticket')).status,403);
 const ticket=await (await invoke(base+'&action=ticket')).json();
 assert(!ticket.url.includes('Bearer'));
 const result=await invoke('http://dsh'+ticket.url,{Range:'bytes=0-5'});
 assert.equal(result.status,206);assert.equal(await result.text(),'sample');
 assert.equal(requests[0].range,'bytes=0-5');
 assert.equal((await invoke(('http://dsh'+ticket.url).replace('output=o1','output=o2'))).status,403);
});

test('client media records use real toolCallId and remain outside collapsed tool groups',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {runInNewContext}=await import('node:vm');
 let client;
 runInNewContext(await readFile(new URL('../lib/client.js',import.meta.url),'utf8'),{window:{__ModuleLoader__:{load:entry=>{client=entry.factory(()=>({createElement(){},useEffect(){},useState(){}}));}}}});
 const event={type:'tool/result',seq:5,data:{message:{toolCallId:'call-1'},meta:{visual_workshop:{title:'preview',items:[]}}}};
 const match=client.visualDefinition.match(event);assert.equal(match.id,'call-1');
 const start={event,location:{kind:'step'}};
 const state=client.visualDefinition.start({},start);
 const node=client.visualDefinition.buildViewNode({start,key:'media-1',id:match.id,state});
 assert.equal(node.groupTree,'turn');assert.equal(node.data.title,'preview');
});
