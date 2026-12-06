import test from 'node:test';
import assert from 'node:assert/strict';
import {publicEntryRoute} from '../core/entry-route.mjs';
const url=q=>new URL('https://example.test/yunji/index.html?'+q);
test('古例介绍直接到古例目录，首页返程明确',()=>{
 assert.deepEqual(publicEntryRoute(url('entry=classical')),{name:'classicstudy',returnTo:{name:'home'}});
});
test('科技介绍固定首发十案题包，不受查询参数指定其他包或动作',()=>{
 assert.deepEqual(publicEntryRoute(url('entry=technology&packVersion=evil&action=delete')),
  {name:'bank',packVersion:'v3.3.0-launch.1',pickerQuery:'',returnTo:{name:'home'}});
});
test('重复入口、原型键和任意目的地不产生路由',()=>{
 for(const q of ['entry=technology&entry=weekly','entry=__proto__','entry=constructor','entry=https://evil.invalid'])assert.equal(publicEntryRoute(url(q)),null);
});
test('每次解析独立，调用者不能改写下一次的固定版本与返程',()=>{
 const a=publicEntryRoute(url('entry=technology'));assert.ok(a);a.returnTo.name='delete';a.packVersion='evil';
 assert.equal(publicEntryRoute(url('entry=technology')).returnTo.name,'home');
 assert.equal(publicEntryRoute(url('entry=technology')).packVersion,'v3.3.0-launch.1');
});
