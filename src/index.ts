import Schema from '@deepseek-ai/schemastery';
import AjvModule from 'ajv/dist/2020.js';
import { hostSchema } from './schema.js';
import { readFileSync } from 'node:fs';
import { WorkshopClient, type Config as Options } from './client.js';
import { Bindings } from './bindings.js';
export const name = 'dsh-fpl-visual-workshop';
export const inject = ['tools', 'attachments'];
export const Config = Schema.object({
  endpoint: Schema.string().description('本地工坊地址；留空使用连接设置或 9360'),
  credentialFile: Schema.string().description('工坊 plugin.json；留空使用统一存储登记'),
  connectionFile: Schema.string().description('本地连接设置文件；通常留空'),
  bindingDirectory: Schema.string().description('会话项目绑定保存目录；通常留空'),
});
const specs = JSON.parse(readFileSync(new URL('./tools.json', import.meta.url), 'utf8'));
const object = (properties: any, required: string[] = []) => ({ type: 'object', properties, required, additionalProperties: false });
const id = { type: 'string', minLength: 1 };
const previewPath = '/v1/visual-workshop/projects/{project_id}/nodes/{node_id}/outputs/{output_id}/preview';
export function apply(ctx: any, options: Options = {}) {
  const client = new WorkshopClient(options), bindings = new Bindings(options.bindingDirectory);
  const Ajv = (AjvModule as any).default || AjvModule;
  const ajv = new Ajv({ strict: false, validateFormats: false });
  const localSpecs = [
    {name:'fpl_visual_bind_project', title:'绑定视觉项目', inputSchema:object({project_id:id,node_id:id},['project_id'])},
    {name:'fpl_visual_binding', title:'读取当前项目与任务', inputSchema:object({})},
    {name:'fpl_visual_preview_output', title:'预览候选图片', inputSchema:object({node_id:id,output_id:id},['node_id','output_id'])},
  ];
  for (const spec of [...specs, ...localSpecs]) if (ctx.tools.get(spec.name)) throw new Error('检测到已有视觉工坊工具，请先停用旧连接器：' + spec.name);
  const register = (spec: any, run: (args: any, exec: any) => Promise<any>) => {
    const validate = ajv.compile(spec.inputSchema);
    const validateOutput = spec.outputSchema ? ajv.compile(spec.outputSchema) : undefined;
    ctx.effect(() => ctx.tools.register({
      name: spec.name, description: spec.description || spec.title, parameters: hostSchema(spec.inputSchema),
      output: {schema:hostSchema(spec.outputSchema || {}), render: (_args: any, value: any) => [{type:'text',text:JSON.stringify(value)}, ...(value.preview_attachment ? [{type:'image',attachment:value.preview_attachment}] : [])], presentationMeta: (_args: any, value: any) => ({title:spec.title,...(value.preview_attachment ? {preview_attachment:value.preview_attachment} : {})})},
      presentCall: () => ({card:'generic',title:spec.title,kind:spec.method === 'GET' ? 'read' : 'execute'}),
      presentResult: (_args: any, result: any) => ({card:'generic', title:spec.title, content:result.meta?.preview_attachment ? [{type:'image',attachment:result.meta.preview_attachment}] : undefined}),
      async execute(args: any, exec: any) {
        exec.signal.throwIfAborted();
        if (!validate(args)) throw new Error('参数不符合工坊接口：' + ajv.errorsText(validate.errors));
        const value = await run(args, exec);
        if (validateOutput && !validateOutput(value)) throw new Error('工坊返回值不符合公开契约');
        return value;
      },
    }));
  };
  async function context(exec: any) {
    const session = String(exec.agent?.sessionId || exec.agent?.id || '');
    const {identity} = await client.credentials();
    const binding = await bindings.get(session, identity);
    return {session,identity,binding};
  }
  async function bound(exec: any) {
    const value = await context(exec);
    if (!value.binding) throw new Error('请先使用 fpl_visual_bind_project 绑定项目');
    await client.request('GET','/v1/visual-workshop/projects/{project_id}',{path:{project_id:value.binding.project_id}},exec.signal);
    return {...value,binding:value.binding};
  }
  for (const spec of specs) register(spec, async (args, exec) => {
    const state = spec.name === 'fpl_visual_list_projects' || spec.name === 'fpl_visual_create_project' || spec.name === 'fpl_visual_generation_options' ? undefined : await bound(exec);
    if (state) {
      if (args.path?.project_id && args.path.project_id !== state.binding.project_id) throw new Error('项目与当前会话绑定不符');
      if (spec.name.endsWith('task_status') || spec.name.endsWith('cancel_task')) {
        const task = await client.request('GET','/v1/visual-workshop/generation-tasks/{task_id}',args,exec.signal);
        if (task.project_id !== state.binding.project_id) throw new Error('任务不属于当前项目');
      }
    }
    const result = await client.request(spec.method,spec.path,args,exec.signal);
    if (state && spec.name === 'fpl_visual_generate') {
      await bindings.set(state.session,state.identity,{...state.binding,tasks:[...new Set([...state.binding.tasks,result.id])]});
    }
    return result;
  });
  register(localSpecs[0], async (args,exec) => {
    const state = await context(exec);
    await client.request('GET','/v1/visual-workshop/projects/{project_id}',{path:args},exec.signal);
    if (args.node_id) {
      const canvas = await client.request('GET','/v1/visual-workshop/projects/{project_id}/canvas',{path:args},exec.signal);
      if (!canvas.nodes.some((n: any)=>n.id === args.node_id)) throw new Error('绑定节点不存在');
    }
    const binding = {...args,tasks:state.binding?.project_id === args.project_id ? state.binding!.tasks : []};
    await bindings.set(state.session,state.identity,binding); return binding;
  });
  register(localSpecs[1], async (_args,exec) => (await bound(exec)).binding);
  register(localSpecs[2], async (args,exec) => {
    const {binding} = await bound(exec);
    const path = {project_id:binding.project_id,...args};
    const data = await client.request('GET',previewPath,{path},exec.signal,true);
    const attachment = await ctx.attachments.saveImage({data,mediaType:'image/jpeg',name:args.output_id + '.jpg'});
    return {...path,preview_attachment:attachment,open_url:new URL('/apps/visual-workshop/projects/' + encodeURIComponent(binding.project_id) + '/canvas',client.endpoint).href};
  });
  const dashboard = ctx.inject(['dshCore'], (scope: any) => scope.effect(() => scope.dshCore.registerApplication({id:'visual-workshop',name:'视觉创作工坊',tools:[],dashboard:{category:'visual',description:'连接本地工坊进行视觉创作',package_name:'@dsh-plugin-fpl/dsh-fpl-visual-workshop',version:'0.1.1',icon:'image',url:new URL('/apps/visual-workshop',client.endpoint).href}})));
  ctx.effect(() => () => dashboard.dispose());
  const skill = ctx.inject(['skills'], (scope: any) => scope.effect(() => scope.skills.register({name:'fpl-visual-workshop',description:'连接工坊、生成图片、查看候选并写回画布',source:'bundled',provider:name,content:readFileSync(new URL('./workflow.md',import.meta.url),'utf8')})));
  ctx.effect(() => () => skill.dispose());
}
