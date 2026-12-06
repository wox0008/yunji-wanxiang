import test from 'node:test';
import assert from 'node:assert/strict';
import {readJsonImport} from '../core/import-file.mjs';
test('大文件在读取前拒绝，提前取消不启动解析',async()=>{
  let reads=0;const file={size:99,arrayBuffer:async()=>{reads++;return new ArrayBuffer(1);}};
  await assert.rejects(readJsonImport(file,{maxBytes:10}),/过大/);assert.equal(reads,0);
  const c=new AbortController();c.abort();await assert.rejects(readJsonImport(file,{signal:c.signal}),/取消/);assert.equal(reads,0);
});
test('解析成功和损坏文件均结束 Worker，工作线程失败不会回退主线程',async()=>{
  const prior=globalThis.Worker;
  try{
    for(const scenario of ['good','bad','failure']){
      let stopped=0;
      globalThis.Worker=class {
        postMessage(data,transfer){assert.equal(transfer[0],data.buffer);queueMicrotask(()=>scenario==='failure'?this.onerror():this.onmessage({data:scenario==='good'?{value:{records:[]}}:{error:'未导入'}}));}
        terminate(){stopped++;}
      };
      const result=readJsonImport({size:2,arrayBuffer:async()=>new ArrayBuffer(2)});
      if(scenario==='good')assert.deepEqual(await result,{records:[]});else await assert.rejects(result);
      assert.equal(stopped,1);
    }
  }finally{globalThis.Worker=prior;}
});
test('导航取消正在处理的文件，终止 Worker 并拒绝恢复旧页面',async()=>{
  const prior=globalThis.Worker,c=new AbortController();let stopped=0;
  try{
    globalThis.Worker=class {postMessage(){queueMicrotask(()=>c.abort());}terminate(){stopped++;}};
    await assert.rejects(readJsonImport({size:2,arrayBuffer:async()=>new ArrayBuffer(2)},{signal:c.signal}),/取消/);assert.equal(stopped,1);
  }finally{globalThis.Worker=prior;}
});
