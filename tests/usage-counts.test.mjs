import test from 'node:test';
import assert from 'node:assert/strict';
import {createUsageCounter,sectionForRoute} from '../core/usage-counts.mjs';
test('计数只发送固定事件、栏目与版本，不携带路由内的私人字段',async()=>{
  const sent=[];const c=createUsageCounter({release:'R10.5.7-wb2',send:async p=>sent.push(p)});
  assert.equal(sectionForRoute({name:'board',id:'PRIVATE_ID',question:'PRIVATE_TEXT'}),'practice');
  await c.track('page_view',sectionForRoute({name:'board',id:'PRIVATE_ID'}));
  assert.deepEqual(sent,[{p_release:'R10.5.7-wb2',p_event:'page_view',p_section:'practice'}]);
  for(const [kind,section] of [['PRIVATE_TEXT','practice'],['page_view','https://private'],['page_view','__proto__']])assert.equal(await c.track(kind,section),false);
  assert.equal(sent.length,1);
});
test('关闭统计、后台和不可用发送器均不发请求，开启后不补发旧行为',async()=>{
  let allowed=false,visible=true,calls=0;
  const c=createUsageCounter({release:'R10.5.7-wb2',allowed:()=>allowed,visible:()=>visible,send:async()=>calls++});
  await c.track('app_open','home');allowed=true;visible=false;await c.track('page_view','home');
  assert.equal(calls,0);visible=true;await c.track('page_view','home');assert.equal(calls,1);
});
test('请求失败不重试、不抛出到练习流程；数量和并发上限不依赖用户标识',async()=>{
  let now=0,calls=0;
  const c=createUsageCounter({release:'R10.5.7-wb2',now:()=>now,send:async()=>{calls++;throw Error('PRIVATE');}});
  assert.equal(await c.track('page_view','home'),false);await c.track('page_view','library');assert.equal(calls,1);
  now=61000;await c.track('page_view','home');assert.equal(calls,2);
  let okay=0;const d=createUsageCounter({release:'R10.5.7-wb2',now:()=>now,send:async()=>okay++});
  for(let i=0;i<100;i++)await d.track('page_view','home');assert.equal(okay,60);
  assert.throws(()=>createUsageCounter({release:'PRIVATE_VERSION',send:()=>{}}));
});
