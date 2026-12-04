import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Bindings } from '../lib/bindings.js';

test('late receipts survive rebinding without changing selected project', async t => {
 const dir=await mkdtemp(join(tmpdir(),'fpl-bindings-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const a=new Bindings(dir), b=new Bindings(dir);
 await a.set('s','o',{project_id:'A',tasks:[]});
 await b.set('s','o',{project_id:'B',tasks:[]});
 await a.record('s','o','A','tasks','late');
 assert.equal((await b.get('s','o')).project_id,'B');
 await b.set('s','o',{project_id:'A',tasks:[]});
 assert.deepEqual((await a.get('s','o')).tasks,['late']);
 assert.equal(await a.get('other','o'),undefined);
 assert.equal(await a.get('s','other'),undefined);
});

test('independent host instances merge concurrent receipts and preserve them on rebind',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'fpl-bindings-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const a=new Bindings(dir),b=new Bindings(dir);
 await a.set('s','o',{project_id:'A',tasks:[]});
 await Promise.all(Array.from({length:12},(_,i)=>(i%2?a:b).record('s','o','A','tasks','t'+i)));
 await Promise.all([a.record('s','o','A','displayed_outputs','out'),b.record('s','o','A','displayed_outputs','out')]);
 await a.set('s','o',{project_id:'A',node_id:'n',tasks:[]});
 const result=await new Bindings(dir).get('s','o');
 assert.equal(result.tasks.length,12);
 assert.deepEqual(result.displayed_outputs,['out']);
});
