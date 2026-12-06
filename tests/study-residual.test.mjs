import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
const root=process.env.YUNJI_AUDIT_ROOT||fileURLToPath(new URL('..',import.meta.url));
const {createWorkbooks}=await import(pathToFileURL(path.join(root,'workbooks.mjs')));
const {createWeeklyStudy}=await import(pathToFileURL(path.join(root,'weekly-study.mjs')));
const {studyEdition,makeStudyCard}=await import(pathToFileURL(path.join(root,'core/weekly-study.mjs')));
const {workbookSpec,WORKBOOK_KIND}=await import(pathToFileURL(path.join(root,'core/reference-workbooks.mjs')));
const esc=s=>String(s??'');
function fixture(scope,number=1,sealed=false){
 const s=workbookSpec(scope),batchId='WB-00000000-0000-4000-8000-'+String(number).padStart(12,'0');
 return {batchId,packId:'YUNJI-REFERENCE',packVersion:s.version,practiceKind:WORKBOOK_KIND,scope,caseId:scope,
  status:sealed?'SEALED':'OPEN',attemptType:'FIRST',createdAtUtc:'2026-11-12T01:00:00Z',
  ...(sealed?{sealedAtUtc:'2026-11-12T01:01:00Z'}:{}),
  responses:Object.fromEntries(s.cases.flatMap(c=>c.questions.map(q=>[q.id,{choice:'A',basis:'合成测试原断'}])))};
}

test('恢复只有同道案笺、没有自己的手记的备份后，共修仍能显示',()=>{
 const e=studyEdition(),own={...fixture(e.scope,1,true),studyWeek:e.week},peer={...fixture(e.scope,2,true),studyWeek:e.week};
 const state={bankCaseBatches:{[own.batchId]:own}};
 const books=createWorkbooks({getState:()=>state});
 const weekly=createWeeklyStudy({getState:()=>state,books,save:()=>true,esc,topbar:()=>'',tabbar:()=>'',getRoute:()=>({name:'weekly',week:e.week})});
 assert.equal(weekly.merge({[e.week]:{peers:[makeStudyCard(peer,e,{author:'同道'})]}}),1);
 assert.doesNotThrow(()=>weekly.render({name:'weekly',week:e.week}));
 assert.match(weekly.render({name:'weekly',week:e.week}),/同道/);
 assert.ok(makeStudyCard(own,e,null),'旧备份里的空手记不影响原断生成');
});

test('同题已看提示而未封存，换另一个练习入口不能重新算独立首断',()=>{
 const source={...fixture('ZY-STOCK-A'),lessonViewed:true,attemptType:'REVIEW'};
 const state={bankCaseBatches:{[source.batchId]:source}};
 const books=createWorkbooks({getState:()=>state,save:()=>true,go:()=>{}});
 const clock=Date.now;Date.now=()=>Date.parse('2026-11-16T12:00:00Z');
 try{books.open('ZY-STOCK-A',false,'2026-11-16');}finally{Date.now=clock;}
 const fresh=books.list().find(b=>b.batchId!==source.batchId);
 assert.ok(fresh);
 assert.equal(fresh.attemptType,'REVIEW');
 assert.equal(source.status,'OPEN');
});

test('先打开两份同题草稿，一份看提示后另一份封存也按复盘处理',()=>{
 const hinted={...fixture('ZY-STOCK-A'),lessonViewed:true,attemptType:'REVIEW'};
 const second=fixture('ZY-STOCK-A',2);
 const state={bankCaseBatches:{[hinted.batchId]:hinted,[second.batchId]:second}};
 const books=createWorkbooks({getState:()=>state,save:()=>true,getRoute:()=>({name:'workbook',batchId:second.batchId,caseId:second.scope}),rerender:()=>{},toast:()=>{}});
 const previous=globalThis.window;globalThis.window={scrollTo:()=>{}};
 try{books.action('seal');}finally{globalThis.window=previous;}
 assert.equal(state.bankCaseBatches[second.batchId].status,'SEALED');
 assert.equal(state.bankCaseBatches[second.batchId].attemptType,'REVIEW');
 assert.equal(state.bankCaseBatches[hinted.batchId].responses['ZY-STOCK-A-Q1'].basis,'合成测试原断');
});

test('已有另一入口草稿再打开时即显示复盘，其他题与封存历史保持原状',()=>{
 const hinted={...fixture('ZY-STOCK-A'),studyWeek:'2026-11-16',lessonViewed:true,attemptType:'REVIEW'};
 const open=fixture('ZY-STOCK-A',2),unrelated=fixture('ZY-STOCK-B',3),sealed=fixture('ZY-STOCK-A',4,true);
 const state={bankCaseBatches:{[hinted.batchId]:hinted,[open.batchId]:open,[unrelated.batchId]:unrelated,[sealed.batchId]:sealed}};
 const before=JSON.stringify(sealed);let dest;
 const books=createWorkbooks({getState:()=>state,save:()=>true,go:r=>{dest=r;}});
 books.open('ZY-STOCK-A');
 assert.equal(dest.batchId,open.batchId);
 assert.equal(state.bankCaseBatches[open.batchId].attemptType,'REVIEW');
 assert.equal(state.bankCaseBatches[unrelated.batchId].attemptType,'FIRST');
 assert.equal(JSON.stringify(state.bankCaseBatches[sealed.batchId]),before);
});

test('资料保存失败时，不让未记录的复盘口径继续进入答卷',()=>{
 const hinted={...fixture('ZY-STOCK-A'),studyWeek:'2026-11-16',lessonViewed:true,attemptType:'REVIEW'};
 const open=fixture('ZY-STOCK-A',2),state={bankCaseBatches:{[hinted.batchId]:hinted,[open.batchId]:open}};
 const old=state.bankCaseBatches;let moved=false,warning='';
 const books=createWorkbooks({getState:()=>state,save:()=>false,go:()=>{moved=true;},toast:s=>{warning=s;}});
 books.open('ZY-STOCK-A');
 assert.equal(moved,false);assert.equal(state.bankCaseBatches,old);assert.match(warning,/保存/);
});

test('同题只有未看提示的空白草稿仍可独立首断',()=>{
 const old={...fixture('ZY-STOCK-A'),studyWeek:'2026-11-16'},state={bankCaseBatches:{[old.batchId]:old}};
 const books=createWorkbooks({getState:()=>state,save:()=>true,go:()=>{}});books.open('ZY-STOCK-A');
 const fresh=books.list().find(b=>b.batchId!==old.batchId);assert.equal(fresh.attemptType,'FIRST');
});
