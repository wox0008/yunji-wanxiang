import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
const root=process.env.YUNJI_AUDIT_ROOT||fileURLToPath(new URL('..',import.meta.url));
const {createWeeklyStudy}=await import(pathToFileURL(path.join(root,'weekly-study.mjs')));
const {studyEdition,makeStudyCard}=await import(pathToFileURL(path.join(root,'core/weekly-study.mjs')));
const {workbookSpec,WORKBOOK_KIND}=await import(pathToFileURL(path.join(root,'core/reference-workbooks.mjs')));
const {parseImportedJson}=await import(pathToFileURL(path.join(root,'core/privacy.mjs')));
const {introExposureFromURL}=await import(pathToFileURL(path.join(root,'core/demo-exposure.mjs')));
const app=readFileSync(path.join(root,'app.mjs'),'utf8');
const key='xiaowo-practice-app-r9',legacyKey='xiaowo-practice-proto-r8';
function fn(name){const i=app.indexOf('function '+name+'(');assert.ok(i>=0,name);const rest=app.slice(i),end=rest.search(/\n(?:async )?function /);return (app.slice(i-6,i)==='async '?'async ':'')+(end<0?rest:rest.slice(0,end));}
function boot(raw,legacy=null){
 const storage=new Map([[key,raw],[legacyKey,legacy]]),writes=[];
 const ctx={LSKEY:key,LEGACY_LSKEY:legacyKey,parseImportedJson,introExposureFromURL,URL,location:{href:'https://example.test/'},configureUsagePolicy:()=>{},esc:String,
  document:{getElementById:()=>null,visibilityState:'visible'},toast:()=>{},console,
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>{writes.push([k,v]);storage.set(k,v);}},
 };
 const code=app.slice(app.indexOf('let savedBookRaw ='),app.indexOf('function allCases()'));
 runInNewContext(code+'\n'+['bookSaveNotice','updateBookSaveNotice','bookIsCurrent','save'].map(fn).join('\n')+
  '\n globalThis.state=()=>S;globalThis.note=()=>bookSaveNotice();',ctx);
 return {ctx,storage,writes};
}
for(const [name,raw]of [['JSON截断','{"records":[],"unfinished":'],['根不是对象','null'],['记录列表损坏','{"records":{}}'],['个别记录为空','{"records":[null]}']]){
 test(name+'：启动提示异常，普通保存不得覆盖原字节',()=>{
  const {ctx,storage,writes}=boot(raw);assert.ok(Array.isArray(ctx.state().records));
  assert.match(ctx.note(),/无法读取|损坏/);
  ctx.state().askDraft={text:'新的输入不应覆盖旧文件'};
  assert.equal(ctx.save(),false);assert.equal(storage.get(key),raw);assert.equal(writes.length,0);
 });
}
test('损坏主记录不回退迁移旧案；不存在主记录时旧版正常迁移',()=>{
 const old=JSON.stringify({records:[],seq:8});const bad=boot('{bad',old);
 assert.equal(bad.writes.length,0);assert.match(bad.ctx.note(),/无法读取|损坏/);
 const clean=boot(null,old);assert.equal(clean.ctx.state().seq,8);assert.equal(clean.writes.length,1);assert.equal(clean.ctx.save(),true);
});
test('有效记录与未知扩展字段完整保留，新用户正常保存',()=>{
 const good={records:[{id:'P1',status:'casting',questionText:'合成原问'}],future:{value:'保留'}};
 const {ctx}=boot(JSON.stringify(good));assert.equal(ctx.note(),'');assert.equal(ctx.state().future.value,'保留');assert.equal(ctx.save(),true);
 const fresh=boot(null);assert.equal(fresh.ctx.save(),true);
});
function weeklyFixture(save=true){
 const e=studyEdition(),id='WB-00000000-0000-4000-8000-000000000001';
 const b={batchId:id,scope:e.scope,caseId:e.scope,studyWeek:e.week,status:'SEALED',packVersion:workbookSpec(e.scope).version,
  packId:'YUNJI-REFERENCE',practiceKind:WORKBOOK_KIND,createdAtUtc:'2026-11-12T01:00:00Z',
  attemptType:'FIRST',sealedAtUtc:'2026-11-12T01:01:00Z',responses:Object.fromEntries(e.case.questions.map(q=>[q.id,{choice:'A',basis:'合成依据'}]))};
 const peer=makeStudyCard({...b,batchId:'WB-00000000-0000-4000-8000-000000000002'},e,{author:'同道'});
 assert.ok(peer);const state={weeklyStudy:{[e.week]:{note:{author:'旧署名',reflection:'旧手记'}}}},route={name:'weekly',week:e.week};
 const fields={'weekly-author':{value:'新署名'},'weekly-reflection':{value:'导入时刚写的手记'}};let renders=0;
 const weekly=createWeeklyStudy({getState:()=>state,save:()=>save,getRoute:()=>route,books:{list:()=>[b]},toast:()=>{},rerender:()=>renders++});
 return {e,peer,state,fields,weekly,renders:()=>renders};
}
test('同页导入完成时取最新手记，不能用读取文件前的旧值重绘',async()=>{
 const f=weeklyFixture(),doc=globalThis.document;globalThis.document={getElementById:id=>f.fields[id]};let finish;
 try{
  const p=f.weekly.importPeer({files:[{size:100,text:()=>new Promise(r=>{finish=r;})}],value:'test'});
  f.fields['weekly-reflection'].value='文件读取期间继续写的手记';finish(JSON.stringify(f.peer));await p;
  assert.equal(f.state.weeklyStudy[f.e.week].note.author,'新署名');assert.equal(f.state.weeklyStudy[f.e.week].note.reflection,'文件读取期间继续写的手记');assert.equal(f.renders(),1);
 }finally{globalThis.document=doc;}
});
test('导入写入失败不重绘、不修改原状态，表单文字仍在',async()=>{
 const f=weeklyFixture(false),before=JSON.stringify(f.state),doc=globalThis.document;globalThis.document={getElementById:id=>f.fields[id]};
 try{await f.weekly.importPeer({files:[{size:100,text:async()=>JSON.stringify(f.peer)}],value:'test'});
  assert.equal(JSON.stringify(f.state),before);assert.equal(f.renders(),0);assert.equal(f.fields['weekly-reflection'].value,'导入时刚写的手记');
 }finally{globalThis.document=doc;}
});
for(const change of ['route','file'])test('备份验签期间'+(change==='route'?'离开页面':'选择另一文件')+'，旧导入不得迟到写入',async()=>{
 let done,imports=0;
 const ctx={route:{name:'library'},fileImportEpoch:1,bookReadError:null,S:{records:[]},
  validateBookBackup:()=>{},verifyBookSeals:()=>new Promise(r=>{done=r;}),
  displayPrefsFrom:v=>v||{},DEFAULT_BANK_DISPLAY:{},hasAskDraft:()=>false,askDraftFrom:()=>null,
  localStorage:{getItem:()=>null},applyBookImport:()=>{imports++;}};
 runInNewContext(fn('prepareBookImport'),ctx);
 const pending=ctx.prepareBookImport({records:[],schema:'xiaowo-practice-r9',exportKind:'FULL_BOOK'});
 if(change==='route')ctx.route={name:'home'};else ctx.fileImportEpoch++;
 done();await pending.catch(e=>assert.match(e.message,/页面|文件|取消/));
 assert.equal(imports,0);
});
