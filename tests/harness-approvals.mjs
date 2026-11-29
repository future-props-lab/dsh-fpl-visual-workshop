/** Isolated packed-plugin acceptance. Mounted by a headless Harness profile, without a web server. */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {writeFile} from 'node:fs/promises';
export const inject=['tools','agents','connection','sessions'];
export function apply(ctx) {
 void (async()=>{
  let writes=0,lastBody;
  const server=createServer(async(req,res)=>{
   res.setHeader('Content-Type','application/json');
   if(req.headers.authorization!=='Bearer isolated-approval-fixture'){res.writeHead(401).end('{}');return;}
   if(req.method==='POST' && req.url==='/v1/visual-workshop/projects') {
    let body='';for await(const chunk of req)body+=chunk;lastBody=JSON.parse(body);writes++;
    res.end(JSON.stringify({id:'fixture-project',...lastBody,status:'draft',revision:0,created_at:'2026-11-27',updated_at:'2026-11-27'}));return;
   }
   res.writeHead(404).end('{}');
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  ctx.effect(()=>()=>new Promise(resolve=>server.close(resolve)));
  const endpoint='http://127.0.0.1:'+server.address().port;
  const credentialFile=process.env.VISUAL_APPROVAL_FIXTURE+'/plugin.json';
  await writeFile(credentialFile,JSON.stringify({endpoint,token:'isolated-approval-fixture'}),{mode:0o600});
  const connector=await import(process.env.VISUAL_PACKED_CONNECTOR+'/lib/index.js');
  ctx.plugin(connector,{endpoint,credentialFile,bindingDirectory:process.env.VISUAL_APPROVAL_FIXTURE+'/bindings'});
  for(let i=0;!ctx.tools.get('fpl_visual_create_project');i++){if(i>100)throw Error('registration timeout');await new Promise(r=>setTimeout(r,20));}
  let handle;
  for(let i=0;i<100;i++){try{handle=await ctx.agents.create({sessionId:'approval-fixture-'+Date.now(),meta:{cwd:process.cwd()}});break;}catch{await new Promise(r=>setTimeout(r,30));}}
  assert(handle,'agent factory available');
  const events=[];ctx.on('session/event',(session,event)=>{if(session.id===handle.agent.session.id)events.push(event);});
  handle.agent.session.append('turn/start',{turn:1});
  const transport=ctx.connection.createSharedFetchHandler('/api');
  let step=0;
  async function attempt(action) {
   step++;handle.agent.session.append('step/start',{turn:1,step});
   const before=events.length;
   const pending=ctx.tools.execute({log:{turn:1,step},agent:handle.agent,calls:[{type:'tool-call',id:'approval-'+step,name:'fpl_visual_create_project',arguments:JSON.stringify({body:{title:'Synthetic approval test',kind:'canvas'}})}],signal:AbortSignal.timeout(15000)});
   let event;
   for(let i=0;!event;i++){event=events.slice(before).find(e=>e.type==='fpl-visual/approval-start');if(i>150)throw Error('no approval event');if(!event)await new Promise(r=>setTimeout(r,20));}
   assert.equal(writes,0,'no mutation before human decision');
   const url='http://127.0.0.1/api/fpl-visual-approvals?'+new URLSearchParams({id:event.data.id,session:handle.agent.sessionId || handle.agent.session.id || handle.agent.id});
   const get=await transport.fetch(new Request(url),ctx.connection.browserPeer);assert.equal(get.status,200,get.ok?'':await get.text());
   const view=await get.json();view.args.body.title='Edited in approval card';
   const response=await transport.fetch(new Request(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,version:view.version,args:view.args})}),ctx.connection.browserPeer);
   assert.equal(response.status,200,await response.text());
   const result=await pending;handle.agent.session.append('step/end',{turn:1,step});return result.results[0].result;
  }
  const rejected=await attempt('reject');assert.equal(rejected.isError,true);assert.equal(writes,0);
  const approved=await attempt('approve');assert.equal(approved.isError,false,JSON.stringify(approved));assert.equal(writes,1);assert.equal(lastBody.title,'Edited in approval card');
  handle.agent.session.append('turn/end',{turn:1,reason:{kind:'completed'}});
  await ctx.sessions.flush(handle.agent.session);
  assert(events.some(e=>e.type==='fpl-visual/approval-update' && e.data.status==='completed'));
  await writeFile(process.env.VISUAL_REPORT,JSON.stringify({passed:true,writes,editedTitle:lastBody.title,events:events.filter(e=>e.type.startsWith('fpl-visual/')).map(e=>({type:e.type,status:e.data.status}))},null,2));
  server.close();process.exit(0);
 })().catch(async error=>{await writeFile(process.env.VISUAL_REPORT,JSON.stringify({passed:false,error:error.stack}));process.exit(1);});
}
