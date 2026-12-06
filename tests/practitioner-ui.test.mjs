import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {followUpsOnly,freeEventDateIssue,freeTimingIssue,freeSettlementReview,civilStamp} from '../core/case-tools.mjs';
import {calendarDate} from '../core/chart-date.mjs';
import {selfQuestionSnapshot} from '../core/practitioner-workflow.mjs';

const app=readFileSync(new URL('../app.mjs',import.meta.url),'utf8');
test('旧本命草稿直接生成候选时采用界面已显示的查盘日',()=>{
  const rec={id:'P1',draft:{birthDate:'1963-02-17',birthZone:'Asia/Taipei'}};let actual;
  const scope={recById:()=>rec,captureCastValues:()=>{},document:{getElementById:id=>id==='candidate-date'?{value:'2027-09-18'}:{innerHTML:''}},natalCandidateComparison:options=>{actual=options.asOfDate;return {asOfDate:actual};},timeSettings:{},schoolSettings:{},baziEngine:null,ziweiEngine:null,S:{},save:()=>true,commitState:(s,save,fn)=>{fn();return {ok:true};},comparisonBasis:()=>'',natalComparisonHTML:()=>'',toast:()=>{}};
  runInNewContext(body('compareNatal'),scope);scope.compareNatal('P1');
  assert.equal(actual,'2027-09-18');assert.equal(rec.draft.comparisonDate,'2027-09-18');
});
test('只重新确认同一断题不清空已经摇出的原始爻值',()=>{
  const draft={mode:'EVENT',text:'款项是否到账？',formalQuestion:'款项是否到账？',type:'OWNED_OR_DUE_RECEIVABLE_RECEIPT',deadline:'2030-12-31',criterion:'到账凭证'};
  const questionSnapshot={...selfQuestionSnapshot(draft),statement:draft.formalQuestion,deadlinePrecision:'DAY',timeBasis:'UTC+08:00',confirmedAtUtc:'2026-11-12T00:00:00Z'};
  const rec={id:'P1',kind:'real',status:'casting',questionSnapshot,questionText:draft.formalQuestion,questionType:draft.type,windowEnd:draft.deadline,draft:{school:'六爻',tosses:[{coins:['字','背','背']},{coins:['背','字','背']}],seed:42}};
  const original=JSON.stringify(rec.draft),scope={route:{name:'ask',id:'P1'},askForm:()=>draft,validateAsk:()=>true,checkAskSubject:()=>true,askHasAlternatives:()=>false,selfQuestionSnapshot,recById:()=>rec,canEditQuestion:()=>true,S:{records:[rec]},save:()=>true,commitState:(s,save,mutate)=>{mutate();return {ok:true};},sameJson:(a,b)=>JSON.stringify(a)===JSON.stringify(b),go:()=>{},structuredClone};
  runInNewContext(body('confirmAsk'),scope);scope.confirmAsk();
  assert.equal(JSON.stringify(rec.draft),original);
  assert.equal(rec.questionSnapshot.confirmedAtUtc,questionSnapshot.confirmedAtUtc);
  draft.formalQuestion='另一笔款项是否到账？';scope.confirmAsk();
  assert.equal(rec.draft.tosses.length,0);
  assert.equal(rec.previousDrafts[0].castDraft.tosses.length,2);
});
test('纯应期原断在窗口末日验案可判命中，保留期限校验',()=>{
  const scope={calendarDate,civilStamp,freeTimingIssue,freeSettlementReview,getTimingCandidates:r=>r.timingCandidates};
  runInNewContext(body('timingJudge'),scope);
  const rec={kind:'real',castTimeUtc:'2027-06-01T02:00:00Z',sealedAtUtc:'2027-06-01T02:01:00Z',windowEnd:'2027-06-21',truth:'YES',truthDate:'2027-06-18',reading:{answer:'TIMING',timingCandidates:[{primary:true,window:['2027-06-12','2027-06-18']}]}};
  assert.equal(scope.timingJudge(rec)?.primaryHit,true);
  assert.equal(scope.timingJudge({...rec,truthDate:'2027-06-22'}),null);
});
function body(name){
  const start=app.indexOf('function '+name+'(');
  assert.ok(start>=0,name+' exists');
  const tail=app.slice(start),end=tail.search(/\n(?:async )?function /);
  return end<0?tail:tail.slice(0,end);
}
test('重复点击当前六爻不会清空两爻或产生保存、重渲染',()=>{
  const rec={id:'P1',draft:{school:'六爻',method:'yao',tosses:[{coins:['字','背','背']},{coins:['背','字','背']}],seed:42,spin:false}};
  const before=JSON.stringify(rec);let writes=0;
  const scope={recById:()=>rec,ensureDraft:r=>r.draft,flushFreeDraft:()=>writes++,syncZiweiInputs:()=>{},save:()=>writes++,render:()=>writes++,METHODS:{六爻:[['yao']]}};
  runInNewContext(body('pickSchool')+'\npickSchool("P1","六爻");',scope);
  assert.equal(JSON.stringify(rec),before);
  assert.equal(writes,0);
});
function collect(window){
  const row={querySelector:s=>s==='.tc-text'?{value:'候选'}:s==='.tc-t0'?{value:window[0]}:s==='.tc-t1'?{value:window[1]}:{checked:true}};
  const scope={document:{querySelectorAll:()=>[row]},freeEventDateIssue,freeTimingIssue};
  runInNewContext(body('collectTimingCandidates'),scope);
  return scope.collectTimingCandidates({kind:'real',castTimeUtc:'2026-11-12T00:00:00Z',windowEnd:'2027-12-31'},'YES');
}
test('主应期不得越过原题期限',()=>assert.throws(()=>collect(['2028-03-01','2028-03-31']),/期限/));
test('主应期不得早于起盘日',()=>assert.throws(()=>collect(['2025-03-01','2025-03-31']),/早于/));
test('起盘当日和期限当日均可作为日精度应期',()=>{
  assert.equal(collect(['2026-11-12','2027-12-31']).length,1);
});


test('应期判断进入独立应期成绩但不扩大成败分母',()=>{
  const records=[{id:'EVENT1',caseId:'E1',kind:'real',status:'done',school:'梅花',sealedAtUtc:'2027-06-01T00:00:00Z',reading:{answer:'YES'},truth:'YES'},
    {id:'TIMING1',caseId:'T1',kind:'real',status:'done',school:'梅花',sealedAtUtc:'2027-06-01T00:00:00Z',questionSnapshot:{selfMode:'TIMING'},reading:{answer:'TIMING',timingCandidates:[{primary:true,window:['2027-06-12','2027-06-18']}]},truth:'YES',truthDate:'2027-06-18'}];
  const blank=()=>'',scope={S:{records},projectFreeResults:r=>r,firstFreeReadings:r=>r,freeQuestionKey:r=>r.caseId,isScoredSchool:r=>!r.questionSnapshot,
    selfMode:r=>r.questionSnapshot?.selfMode||'EVENT',freeSettlementReview:()=>null,freeChartIssue:()=>'',getTimingCandidates:r=>r.timingCandidates||[],timingJudge:()=>({primaryHit:true,anyHit:true}),
    MIN_SAMPLE:15,recentPracticeHTML:blank,topbar:blank,tabbar:blank,bank:{coachingHTML:blank,renderScoreSection:blank},prospective:{scoreSection:blank},workbooks:{scoreSection:blank},
    judge:()=>({transition:'KEEP_CORRECT'}),esc:s=>s||'',TYPE_NAMES:{}};
  runInNewContext(body('renderScore'),scope);const html=scope.renderScore();
  assert.match(html,/已决原断 1 份/);
  assert.match(html,/有窗口已决 1 份原断 · 主应期命中 1\/1/);
});

test('手动改出生时间后去除先前候选假设标签',()=>{
  const draft={birthDate:'1963-02-17',birthTime:'02:00',birthZone:'Asia/Taipei',birthTimeAssumption:{time:'02:00'},birthOffset:480};
  const fields={'zw-birth-date':{value:'1963-02-17'},'zw-birth-time':{value:'04:00'},'birth-zone':{value:'Asia/Taipei'}};
  const scope={document:{getElementById:id=>fields[id]||null}};
  runInNewContext(body('syncZiweiInputs'),scope);scope.syncZiweiInputs(draft);
  assert.equal(draft.birthTime,'04:00');assert.equal(draft.birthTimeAssumption,undefined);assert.equal(draft.birthOffset,undefined);
});

test('空草稿可另开问，部分比较和正式断题草稿受保护',()=>{
  const scope={};runInNewContext(body('hasAskDraft'),scope);
  assert.equal(scope.hasAskDraft({}),false);
  assert.equal(scope.hasAskDraft({text:'',optionA:'选择甲'}),true);
  assert.equal(scope.hasAskDraft({text:'',formalQuestion:'尚在整理的问题'}),true);
});
test('切换重复钟时偏移会清除旧候选假设',()=>{
  const draft={birthDate:'2024-10-27',birthTime:'02:00',birthZone:'Europe/Berlin',birthOffset:120,birthTimeAssumption:{time:'02:00',offsetMinutes:120}};
  const fields={'zw-birth-date':{value:draft.birthDate},'zw-birth-time':{value:draft.birthTime},'birth-zone':{value:draft.birthZone},'birth-offset':{value:'60',dataset:{birthClock:'2024-10-27|02:00|Europe/Berlin'}}};
  const scope={document:{getElementById:id=>fields[id]||null}};
  runInNewContext(body('syncZiweiInputs'),scope);scope.syncZiweiInputs(draft);
  assert.equal(draft.birthOffset,60);assert.equal(draft.birthTimeAssumption,undefined);
});
test('浏览日期和回访差异不把同一归档原断变为备份冲突',()=>{
  const record={id:'P88',status:'archived',sealHash:'same',sealedAtUtc:'2027-06-01',sealedViewDate:'2027-12-31',reading:{answer:'COMPARE',choice:'A'},ziweiViewDate:'2027-12-31',ziweiViewYear:2027};
  const remote={...record,ziweiViewDate:'2028-12-31',ziweiViewYear:2028,followUps:[{text:'后续进展'}]};
  assert.equal(followUpsOnly(record,remote),true);
  assert.equal(followUpsOnly(record,{...remote,sealedViewDate:'2028-12-31'}),false);
  assert.equal(followUpsOnly(record,{...remote,reading:{answer:'COMPARE',choice:'B'}}),false);
});
