import { createUserMessage } from '@deepseek-ai/dsh-llm';
import { Service } from '@deepseek-ai/cordis';
import { readFile, writeFile } from 'node:fs/promises';
export function apply(ctx) {
 class CoreRegistry extends Service {constructor(ctx){super(ctx,'dshCore',true);} registerApplication(){return()=>{};} }
 ctx.plugin(CoreRegistry);
 ctx.inject(['tools','agents','attachments'],scope=>{
  const controller=new AbortController();scope.effect(()=>()=>controller.abort());
  void (async()=>{
   for(let i=0;!scope.tools.get('fpl_visual_binding');i++){if(i>200)throw Error('connector not registered');await new Promise(r=>setTimeout(r,50));}
   const fixture=JSON.parse(await readFile(process.env.VISUAL_FIXTURE,'utf8'));
   const handle=await scope.agents.create({sessionId:'visual-e2e-'+Date.now(),meta:{cwd:process.cwd()}});
   handle.agent.session.append('turn/start',{turn:1});
   handle.agent.session.append('user/message',createUserMessage({content:[{type:'text',text:'Isolated connector acceptance: generate, preview, select.'}],source:{kind:'user'}}),{surfaceOp:'append'});
   let serial=0;
   async function call(name,args={}) {
    handle.agent.session.append('step/start',{turn:1,step:serial+1});
    const batch=await scope.tools.execute({log:{turn:1,step:serial+1},agent:handle.agent,calls:[{type:'tool-call',id:'visual-'+(++serial),name,arguments:JSON.stringify(args)}],signal:controller.signal});
    handle.agent.session.append('step/end',{turn:1,step:serial});
    const result=batch.results[0].result;
    if(result.isError)throw Error(JSON.stringify(result));
    return result;
   }
   await call('fpl_visual_bind_project',{project_id:fixture.project});
   const generated=await call('fpl_visual_generate',{path:{project_id:fixture.project},body:{kind:'image',model_id:fixture.model,prompt:'deterministic blue image',size:'2048x2048'}});
   const task=generated.value?.id || JSON.parse(generated.content[0].text).id;
   let status;
   for(let i=0;i<100;i++) {const reply=await call('fpl_visual_task_status',{path:{task_id:task}});status=reply.value||JSON.parse(reply.content[0].text);if(status.status==='completed')break;await new Promise(r=>setTimeout(r,100));}
   if(status.status!=='completed')throw Error('task incomplete '+status.status);
   const path={project_id:fixture.project};
   const getCanvas=async()=>{const r=await call('fpl_visual_get_canvas',{path});return r.value||JSON.parse(r.content[0].text);};
   const canvas=await getCanvas(),node=canvas.nodes.find(n=>n.id===status.canvas_node_id).id;
   const listing=await call('fpl_visual_list_outputs',{path:{...path,node_id:node}});
   const outputs=listing.value||JSON.parse(listing.content[0].text),output=outputs.items.find(o=>o.generation_task_id===task).id;
   const preview=await call('fpl_visual_preview_output',{node_id:node,output_id:output});
   if(!preview.content.some(b=>b.type==='image'))throw Error('missing image block');
   await call('fpl_visual_select_output',{path:{...path,node_id:node},body:{output_id:output,expected_revision:canvas.revision}});
   await writeFile(process.env.VISUAL_REPORT,JSON.stringify({status:'passed',task_id:task,node_id:node,output_id:output,preview,canvas:await getCanvas()},null,2));
   handle.agent.session.append('turn/end',{turn:1,reason:{kind:'completed'}});
   await handle.agent.session.flush?.();
  })().catch(async e=>{await writeFile(process.env.VISUAL_REPORT,JSON.stringify({status:'failed',message:e.stack}));});
 });
}
