import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
const root=process.env.YUNJI_AUDIT_ROOT||fileURLToPath(new URL('..',import.meta.url));
const {createWeeklyStudy}=await import(pathToFileURL(path.join(root,'weekly-study.mjs')));
const {workbookSpec,WORKBOOK_KIND,CLASSIC_SOURCE,CONTEST_PAPER}=await import(pathToFileURL(path.join(root,'core/reference-workbooks.mjs')));
const esc=s=>String(s??'');
function fixture(scope,week,sealed=false){
 const spec=workbookSpec(scope);
 return {batchId:'WB-00000000-0000-4000-8000-000000000001',practiceKind:WORKBOOK_KIND,
  packId:'YUNJI-REFERENCE',packVersion:spec.version,scope,caseId:scope,studyWeek:week,
  status:sealed?'SEALED':'OPEN',attemptType:'FIRST',createdAtUtc:'2026-11-16T01:00:00Z',
  ...(sealed?{sealedAtUtc:'2026-11-16T02:00:00Z'}:{}),
  responses:Object.fromEntries(spec.cases.flatMap(c=>c.questions.map(q=>[q.id,{choice:'A',basis:'合成原断'}])))};
}
test('古例共修先留原断后开放含验案的原文，赛事必要原题仍可读取',()=>{
 const clock=Date.now;Date.now=()=>Date.parse('2026-11-16T12:00:00Z');
 try{
  const batch=fixture('ZY-STOCK-A','2026-11-16'),state={};
  const weekly=createWeeklyStudy({getState:()=>state,books:{list:()=>[batch]},esc,topbar:()=>'',tabbar:()=>'',getRoute:()=>({name:'weekly',week:batch.studyWeek})});
  const before=weekly.render({name:'weekly',week:batch.studyWeek});
  assert.ok(!before.includes('href="'+CLASSIC_SOURCE+'"'));
  assert.match(before,/《增删卜易》/);
  Object.assign(batch,fixture('ZY-STOCK-A',batch.studyWeek,true));
  assert.ok(weekly.render({name:'weekly',week:batch.studyWeek}).includes('href="'+CLASSIC_SOURCE+'"'));
  assert.ok(weekly.render({name:'weekly',week:'2026-11-09'}).includes('href="'+CONTEST_PAPER+'"'));
 }finally{Date.now=clock;}
});
test('古例邀断笺保留书名出处，但不在独断前引向原断和结局全文',async()=>{
 const clock=Date.now,location=globalThis.location;Date.now=()=>Date.parse('2026-11-16T12:00:00Z');globalThis.location={href:'https://example.test/index.html'};
 try{
  let slip='';const route={name:'weekly',week:'2026-11-16'};
  const weekly=createWeeklyStudy({getState:()=>({}),getRoute:()=>route,books:{list:()=>[],printable:async()=>'<div>原盘</div>'},esc,openSheet:s=>{slip=s;}});
  await weekly.action('printInvite',route.week);
  assert.ok(slip.includes('原盘'));assert.match(slip,/《增删卜易》/);
  assert.ok(!slip.includes('href="'+CLASSIC_SOURCE+'"'));
  assert.ok(slip.includes('study=2026-11-16'));
 }finally{Date.now=clock;globalThis.location=location;}
});
