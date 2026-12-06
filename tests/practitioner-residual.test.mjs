import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {commitState} from '../core/prospective.mjs';
import {selfQuestionSnapshot} from '../core/practitioner-workflow.mjs';
const app=readFileSync(new URL('../app.mjs',import.meta.url),'utf8');
function body(name){
  const start=app.indexOf('function '+name+'(');assert.ok(start>=0,name+' exists');
  const tail=app.slice(start),end=tail.search(/\n(?:async )?function /);return end<0?tail:tail.slice(0,end);
}
function scope(extra={}){
  return {structuredClone,commitState,S:{records:[],askDraft:{}},save:()=>true,toast:()=>{},render:()=>{},closeSheet:()=>{},route:{name:'ask'},...extra};
}
test('放弃当前新问只清除该草稿，保存失败保留身份和出生资料',()=>{
  const kept={id:'P0',sealedAtUtc:'2026-11-12',reading:{text:'原断'}},draft={text:'新问',subjectId:'A',birthDraft:{birthDate:'1980-03-12'}};
  const ctx=scope({S:{records:[kept],askDraft:structuredClone(draft)},save:()=>false});
  runInNewContext(body('confirmDiscardAskDraft'),ctx);ctx.confirmDiscardAskDraft();
  assert.deepEqual(ctx.S.askDraft,draft);assert.deepEqual(ctx.S.records,[kept]);
  ctx.save=()=>true;ctx.confirmDiscardAskDraft();assert.equal(Object.keys(ctx.S.askDraft).length,0);assert.deepEqual(ctx.S.records,[kept]);
});
test('新问身份解除清出生资料和关联，改代称及仅取消生辰各有独立语义',()=>{
  const draft={text:'所问',subjectAlias:'乙',subjectId:'A',subjectAliasConfirmed:'甲',birthDraft:{birthDate:'1980-03-12'}};
  const ctx=scope({askForm:()=>structuredClone(draft),renderAskChange:()=>{}});
  runInNewContext(body('changeAskSubject'),ctx);
  ctx.changeAskSubject('different');assert.equal(ctx.S.askDraft.subjectId,undefined);assert.equal(ctx.S.askDraft.birthDraft,undefined);assert.equal(ctx.S.askDraft.subjectAlias,'乙');
  ctx.changeAskSubject('same');assert.equal(ctx.S.askDraft.subjectId,'A');assert.equal(ctx.S.askDraft.birthDraft.birthDate,'1980-03-12');assert.equal(ctx.S.askDraft.subjectAliasConfirmed,'乙');
  ctx.changeAskSubject('birth');assert.equal(ctx.S.askDraft.subjectId,'A');assert.equal(ctx.S.askDraft.birthDraft,undefined);
  ctx.save=()=>false;const before=structuredClone(ctx.S);ctx.changeAskSubject('different');assert.deepEqual(ctx.S,before);
});
test('未封存和已封存笔记均可检索，封存后不索引遗留草稿',()=>{
  const ctx=scope({GUIDE_FIELDS:[['method'],['opposition']],getTimingCandidates:r=>r?.timingCandidates||[]});
  runInNewContext(body('freeReadingSearchText'),ctx);
  const reading={text:'原断正文',evidenceSteps:{method:'原法出处',opposition:'相反依据'},chartNotes:[{fact:'巽四宫',role:'支持证据',text:'宫位盘注'}],lineNotes:[{role:'世爻',text:'原有爻注'}],timingCandidates:[{text:'应期',window:['2027-01-01','2027-01-02']}]};
  for(const rec of [{readingDraft:reading},{sealedAtUtc:'2026-11-12',reading,readingDraft:{text:'遗留草稿'}}]){
    const text=ctx.freeReadingSearchText(rec).join(' ');
    for(const value of ['原断正文','原法出处','相反依据','巽四宫','宫位盘注','原有爻注','2027-01-02'])assert.ok(text.includes(value),value);
    assert.ok(!text.includes('遗留草稿'));
  }
  assert.equal(ctx.freeReadingSearchText({}).filter(Boolean).length,0);
});
test('改问事人须先明确取舍，旧草稿也从来源记录恢复归属',()=>{
  const original={id:'P0',questionSnapshot:{subjectId:'A',subjectAlias:'甲'}};let prompts=0;
  const ctx=scope({S:{records:[original]},recById:id=>id==='P0'?original:null,esc:s=>s,openSheet:()=>prompts++});
  runInNewContext(body('askSubjectInfo')+'\n'+body('checkAskSubject'),ctx);
  assert.equal(ctx.checkAskSubject({subjectId:'A',subjectAlias:'甲'}),true);
  assert.equal(ctx.checkAskSubject({subjectId:'A',subjectAlias:'乙',birthDraft:{natalCarriedFrom:'P0'}}),false);
  assert.equal(ctx.checkAskSubject({subjectId:'A',subjectAlias:'',birthDraft:{natalCarriedFrom:'P0'}}),false);
  assert.equal(ctx.checkAskSubject({subjectId:'A',subjectAlias:'乙',subjectAliasConfirmed:'乙'}),true);
  assert.equal(ctx.checkAskSubject({subjectAlias:'乙'}),true);assert.equal(prompts,2);
});
test('备份保留已确认的代称及生辰，隐藏身份草稿可被识别和放弃',()=>{
  const ctx=scope({TYPE_NAMES:{},SUBJECTS:[],calendarDate:v=>v||null});
  runInNewContext(body('askDraftFrom')+'\n'+body('hasAskDraft'),ctx);
  const draft={text:'',subjectAlias:'甲的新代称',subjectAliasConfirmed:'甲的新代称',subjectId:'A',birthDraft:{birthDate:'1980-03-12'}};
  const restored=ctx.askDraftFrom(JSON.parse(JSON.stringify(draft)));
  assert.equal(restored.subjectAliasConfirmed,draft.subjectAliasConfirmed);assert.equal(restored.subjectId,'A');assert.deepEqual(restored.birthDraft,draft.birthDraft);
  assert.equal(ctx.hasAskDraft({subjectId:'A'}),true);assert.equal(ctx.hasAskDraft({}),false);
});
test('已起盘未封存改为另一人：归档旧盘和生辰，要求重新录入新人生辰',()=>{
  const draft={mode:'INTERPRET',text:'乙的问题',formalQuestion:'乙的问题',subjectAlias:'乙',resetSubject:true};
  const rec={id:'P1',kind:'real',status:'reading',questionText:'甲的问题',questionSnapshot:{subjectId:'A',subjectAlias:'甲'},
    draft:{school:'八字',method:'natal',birthDate:'1980-03-12',birthTime:'10:30'},chart:{original:true},chartKind:'bazi',
    baziBirth:{date:'1980-03-12'},natalReference:{longitude:120},readingDraft:{text:'甲的旧判断'}};
  const ctx=scope({S:{records:[rec]},route:{name:'ask',id:'P1'},askForm:()=>structuredClone(draft),validateAsk:()=>true,checkAskSubject:()=>true,
    crypto:{randomUUID:()=>'B'},selfQuestionSnapshot,recById:()=>rec,canEditQuestion:()=>true,sameJson:(a,b)=>JSON.stringify(a)===JSON.stringify(b),go:()=>{}});
  runInNewContext(body('confirmAsk'),ctx);ctx.confirmAsk();
  assert.equal(rec.questionSnapshot.subjectId,'PERSON-B');assert.equal(rec.draft.birthDate,'');assert.equal(rec.draft.birthTime,'');
  assert.equal(rec.baziBirth,undefined);assert.equal(rec.natalReference,undefined);assert.equal(rec.status,'casting');
  assert.equal(rec.previousDrafts[0].castDraft.birthDate,'1980-03-12');assert.equal(rec.previousDrafts[0].reading.text,'甲的旧判断');
});
test('盘注修改保留宫位事实，删除只影响选中项；封存、坏索引和保存失败均受保护',()=>{
  const notes=[{fact:'巽四宫',role:'待核',text:'旧内容'},{fact:'坎一宫',role:'支持证据',text:'另一条'}];
  const state={records:[{id:'P1',status:'reading',readingDraft:{chartNotes:structuredClone(notes)}}]};
  const ctx=scope({S:state,recById:id=>state.records.find(r=>r.id===id),flushFreeDraft:()=>{},renderChartNotes:()=>{},
    CHART_NOTE_ROLES:['待核','支持证据','相反证据'],document:{getElementById:id=>({value:id==='chart-note-text'?'新内容':'相反证据'})}});
  runInNewContext(['editableChartNote','updateChartNote','deleteChartNote'].map(body).join('\n'),ctx);
  ctx.updateChartNote('P1',0);assert.deepEqual(state.records[0].readingDraft.chartNotes[0],{fact:'巽四宫',role:'相反证据',text:'新内容'});
  assert.equal(state.records[0].readingDraft.chartNotes.length,2);
  ctx.save=()=>false;const before=structuredClone(state);ctx.deleteChartNote('P1',0);assert.deepEqual(state,before);
  ctx.save=()=>true;ctx.deleteChartNote('P1',99);assert.deepEqual(state,before);
  ctx.deleteChartNote('P1',0);assert.deepEqual(state.records[0].readingDraft.chartNotes,[notes[1]]);
  state.records[0].sealedAtUtc='2026-11-12';const sealed=structuredClone(state);ctx.updateChartNote('P1',0);ctx.deleteChartNote('P1',0);assert.deepEqual(state,sealed);
});
