import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {installUiActions,parseAction,runAction} from '../core/ui-actions.mjs';
const el={value:'2030-01-01',checked:true,dataset:{caseId:'case-1'}};
test('声明式交互保留嵌套路由、文本、表单和停止冒泡，不执行代码',()=>{
  assert.deepEqual(parseAction('go({name:"workbook",returnTo:{name:"library"}}, {replace:true})',el).args,[{name:'workbook',returnTo:{name:'library'}},{replace:true}]);
  assert.deepEqual(parseAction("bankAction('methodValue','a|'+this.value)",el).args,['methodValue','a|2030-01-01']);
  assert.deepEqual(parseAction('bankAction("wxOrb",["natal",Number(this.value)])',{value:'2.5'}).args,['wxOrb',['natal',2.5]]);
  let stopped=false,called=false;
  runAction("event.stopPropagation();go({name:'home'})",el,{stopPropagation:()=>stopped=true},{go:()=>called=true});
  assert.ok(stopped&&called);
  assert.equal(parseAction('if(this.value) setLongitude(this.value)',{value:''}).skip,true);
});
test('恶意事件不执行任意调用、属性、语句、原型或过深结构',()=>{
  let calls=0;const handlers={go:()=>calls++};
  for(const source of ['go({});fetch("https://attacker")','go(this.constructor)','go({__proto__:{}})','go(window.localStorage)','constructor("alert(1)")','go(alert(1))','go(1e999)','go('+ '['.repeat(40)+'1'+']'.repeat(40)+')'])assert.throws(()=>runAction(source,el,{},handlers));
  assert.equal(calls,0);
});
test('失焦时通过声明式动作补存当前字段值',()=>{
  const doc = new EventTarget();
  const saved = [];
  const field = {
    value: '设备验收',
    getAttribute: name => name === 'data-ui-blur' ? "bankInput('basis','bazi',this.value)" : null,
  };
  installUiActions({bankInput: (...args) => saved.push(args)}, doc);
  const blur = new Event('blur');
  Object.defineProperty(blur, 'composedPath', {value: () => [field, doc]});
  doc.dispatchEvent(blur);
  assert.deepEqual(saved, [['basis', 'bazi', '设备验收']]);
});
test('展开详情只标记本详情的参阅，收起时不标记',()=>{
  const doc = new EventTarget();
  const viewed = [];
  const detail = (id, open) => ({
    open,
    getAttribute: name => name === 'data-ui-toggle' ? `if(this.open) markSeen('${id}',this.open)` : null,
  });
  const inner = detail('inner', false);
  const outer = detail('outer', true);
  installUiActions({markSeen: (...args) => viewed.push(args)}, doc);
  const toggle = new Event('toggle');
  Object.defineProperty(toggle, 'composedPath', {value: () => [inner, outer, doc]});
  doc.dispatchEvent(toggle);
  assert.deepEqual(viewed, []);
  inner.open = true;
  doc.dispatchEvent(toggle);
  assert.deepEqual(viewed, [['inner', true]]);
});
test('最终源码不依赖内联事件或宽松脚本策略',()=>{
  const root=new URL('../',import.meta.url),html=readFileSync(new URL('index.html',root),'utf8');
  assert.ok(html.includes("script-src 'self';"));assert.ok(html.includes("worker-src 'self'"));
  for(const dir of ['', 'core/'])for(const name of readdirSync(new URL(dir,root)).filter(n=>n.endsWith('.mjs'))){
    assert.doesNotMatch(readFileSync(new URL(dir+name,root),'utf8'),/\son[a-z][\w:-]*\s*=\s*\\?["']/i,'inline event in '+name);
  }
});
