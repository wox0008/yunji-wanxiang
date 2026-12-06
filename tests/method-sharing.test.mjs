
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {readIntroExposures,mergeIntroExposures} from '../core/demo-exposure.mjs';
import {studyEdition,makeStudyCard,readStudyCard} from '../core/weekly-study.mjs';
import {WORKBOOK_KIND} from '../core/reference-workbooks.mjs';
import {sharedStudyCard} from '../core/share-privacy.mjs';
import {sealFreeOriginal,verifyFreeSeal,verifyBankSeal} from '../core/record-integrity.mjs';
const source=readFileSync(new URL('../app.mjs',import.meta.url),'utf8');
const m=existsSync(new URL('../core/method-provenance.mjs',import.meta.url))?await import('../core/method-provenance.mjs'):{};
const when='2026-11-12T01:00:00Z';
const preset={id:'CP-00000000-0000-4000-8000-000000000001',name:'试用盘式',revision:1,methodSource:{name:'取用法',tradition:'自填口径',sourceType:'BOOK',sourceText:'公开书目',lineage:'PRIVATE_TEACHER',publicCredit:'公开代称'}};
function example(extra={}){
 const e=studyEdition('2026-11-16',Date.parse('2026-11-17T00:00:00Z'));
 const b={practiceKind:WORKBOOK_KIND,batchId:'WB-00000000-0000-4000-8000-000000000001',packId:'YUNJI-REFERENCE',packVersion:e.version,caseId:e.scope,scope:e.scope,studyWeek:e.week,status:'SEALED',createdAtUtc:when,sealedAtUtc:when,attemptType:'REVIEW',responses:Object.fromEntries(e.case.questions.map(q=>[q.id,{choice:q.choices[0],basis:'PRIVATE_BASIS',timing:'2027年春',boardNote:'PRIVATE_NOTE'}])),...extra};return {e,b};
}
test('保存参阅失败不清 URL，恢复后即使内存已合并也必须重试保存',()=>{
 const start=source.indexOf('function syncIntroExposures()'),end=source.indexOf('\nfunction refreshIntroExposures',start);
 let ok=false,calls=0;const replaced=[];
 const ctx={S:{},pendingIntroExposures:['google-ipo'],readIntroExposures,mergeIntroExposures,localStorage:{getItem:()=>null},save:()=>{calls++;return ok;},URL,location:{href:'https://example.test/index.html?demo=google-ipo&entry=technology'},history:{state:{route:{name:'bank'}},replaceState:(...args)=>replaced.push(args)}};
 runInNewContext(source.slice(start,end),ctx);ctx.syncIntroExposures();assert.equal(replaced.length,0);assert.equal(ctx.pendingIntroExposures.length,1);ok=true;ctx.syncIntroExposures();assert.ok(calls>=2);assert.equal(replaced.length,1);assert.equal(ctx.pendingIntroExposures.length,0);assert.ok(replaced[0][2].href.includes('entry=technology'));
});
test('方法来源按值保存，私密师承单独筛选，空来源可省略',()=>{
 assert.equal(typeof m.methodSnapshot,'function');assert.equal(m.normalizeMethodSource({}),null);
 const p=structuredClone(preset);const s=m.methodSnapshot(p,{school:'六爻',dayBoundary:'ZI'},when);p.methodSource.sourceText='改后';assert.equal(s.details.sourceText,'公开书目');
 assert.ok(!JSON.stringify(m.publicMethodSnapshot(s,{method:true})).includes('PRIVATE_TEACHER'));
 assert.equal(m.publicMethodSnapshot(s,{lineage:true}).details.lineage,'PRIVATE_TEACHER');assert.equal(m.publicMethodSnapshot(s,{}),null);
});
test('新原断绑定方法来源，旧 v2 原断仍可校验',async()=>{
 assert.equal(typeof m.methodSnapshot,'function');
 const r={kind:'real',caseId:'SELF-P1',questionText:'合成问',school:'六爻',method:'manual',reading:{answer:'ABSTAIN',text:''},sealedAtUtc:when,chart:{moving:[]},methodSource:m.methodSnapshot(preset,{school:'六爻'},when)};
 const sealed={...r,...await sealFreeOriginal(r)};assert.equal(await verifyFreeSeal(sealed),'VERIFIED');assert.equal(await verifyFreeSeal({...sealed,methodSource:{...sealed.methodSource,details:{...sealed.methodSource.details,name:'改动'}}}),'MISMATCH');
 const old=JSON.parse(readFileSync(new URL('fixtures/method-sharing-v2-seals.json',import.meta.url)));assert.equal(await verifyFreeSeal(old.free),'VERIFIED');assert.equal(await verifyBankSeal(old.bank),'VERIFIED');
});
test('共修保留提示后与已知答案两种原因，旧版不伪造细分状态',()=>{
 const {e,b}=example();const hinted=makeStudyCard({...b,lessonViewed:true},e),known=makeStudyCard({...b,known:true},e);
 assert.equal(hinted.exposure?.hintUsed,true);assert.equal(known.exposure?.outcomeKnown,true);assert.equal(hinted.attemptType,'REVIEW');
 const legacy={...known,kind:'YUNJI_WEEKLY_CARD_V1'};delete legacy.exposure;delete legacy.disclosure;
 const parsed=readStudyCard(legacy,e);assert.equal(parsed.exposure?.status,'UNRECORDED');assert.equal(parsed.attemptType,'REVIEW');
});
test('应期与依据盘注独立分享，默认不泄漏文本，旧开关兼容',()=>{
 const {e,b}=example();const original=makeStudyCard(b,e),before=JSON.stringify(original);
 const timing=sharedStudyCard(original,{timing:true});assert.equal(timing.responses[e.case.questions[0].id].timing,'2027年春');assert.equal(timing.responses[e.case.questions[0].id].basis,'');assert.equal(timing.responses[e.case.questions[0].id].boardNote,undefined);
 assert.ok(!JSON.stringify(sharedStudyCard(original,{})).includes('PRIVATE_'));
 assert.equal(sharedStudyCard(original,{annotations:true}).responses[e.case.questions[0].id].basis,'PRIVATE_BASIS');assert.equal(JSON.stringify(original),before);
});
test('新版案笺来源及公开范围可往返，追加说明保留真实时间',()=>{
 assert.equal(typeof m.methodSnapshot,'function');const {e,b}=example();
 b.methodSources={[e.scope]:m.methodSnapshot(preset,{school:'六爻'},when)};
 const card=makeStudyCard(b,e,{publicExplanation:'公开追加说明',publicExplanationAtUtc:'2026-11-12T02:00:00Z'});
 const shared=sharedStudyCard(card,{method:true,explanation:true,timing:true});const parsed=readStudyCard(JSON.parse(JSON.stringify(shared)),e);
 assert.ok(parsed);assert.equal(parsed.methodSource.details.name,'取用法');assert.equal(parsed.methodSource.details.lineage,undefined);assert.equal(parsed.publicExplanation.atUtc,'2026-11-12T02:00:00Z');assert.equal(parsed.disclosure.timing,true);assert.equal(parsed.disclosure.basis,false);
});

test('追加说明按独立元数据恢复，不改原断且只接受有效时间与指纹键',()=>{
 const sealed={id:'P1',sealedAtUtc:when,sealHash:'a'.repeat(64),reading:{text:'PRIVATE'}};
 const state={records:[sealed],bankMeta:{}};const before=JSON.stringify(state.records);
 const metadata={defaultMethodPresetId:preset.id,publicNotes:{['a'.repeat(64)]:[{text:'公开说明',atUtc:'2026-11-12T02:00:00Z',phase:'POST_SEAL'}],bad:[{text:'ignore',atUtc:when}]}};
 m.mergeMethodMeta(state,metadata);m.mergeMethodMeta(state,metadata);
 assert.equal(state.bankMeta.publicNotes['a'.repeat(64)].length,1);assert.equal(state.bankMeta.publicNotes.bad,undefined);assert.equal(JSON.stringify(state.records),before);assert.equal(state.bankMeta.defaultMethodPresetId,preset.id);
});
test('旧 v2 不能附加未受指纹保护的新来源，首断不能带已知结果标记',async()=>{
 const old=JSON.parse(readFileSync(new URL('fixtures/method-sharing-v2-seals.json',import.meta.url)));
 assert.equal(await verifyFreeSeal({...old.free,methodSource:{details:{name:'追加'}}}),'MISMATCH');assert.equal(await verifyBankSeal({...old.bank,methodSources:{}}),'MISMATCH');
 const {e,b}=example();const card=makeStudyCard({...b,known:true},e);
 assert.equal(readStudyCard({...card,attemptType:'FIRST'},e),null);
 assert.equal(readStudyCard({...card,publicExplanation:{text:'倒填时间',atUtc:'2026-11-11T00:00:00Z'}},e),null);
});

test('方法来源使用实际成盘经度与时区，不把全局偏好写成生效参数',()=>{
 const begin=source.indexOf('function freeMethodActual(rec)'),end=source.indexOf('function setReadingMethodSource',begin);
 const ctx={};runInNewContext(source.slice(begin,end),ctx);
 const actual=ctx.freeMethodActual({school:'八字',method:'natal',chartKind:'bazi',timeSettings:{timeMode:'TRUE_SOLAR',longitudeDeg:120,dayBoundary:'ZI'},schoolSettings:{baziQiYunDays:2,ziweiYearDivide:'exact',dstMode:'off'},baziInput:{timeMode:'TRUE_SOLAR',longitudeDeg:116.41,dayBoundary:'ZI',utcOffsetMinutes:-300,qiYunDays:2},baziBirth:{timeZone:'America/New_York',utcOffsetMinutes:-300}});
 assert.equal(actual.timeSettings.longitudeDeg,116.41);assert.equal(actual.timeSettings.utcOffsetMinutes,-300);assert.equal(actual.schoolSettings.dstMode,undefined);assert.equal(actual.schoolSettings.ziweiYearDivide,undefined);
});

test('题库重载只更新题库字段，保留参阅与私人说明元数据',()=>{
 const code=readFileSync(new URL('../bank.mjs',import.meta.url),'utf8');
 const a=code.indexOf('      s.bankMeta = {'),b=code.indexOf('\n      };',a)+9;
 const prior={introExposures:['google-ipo'],defaultMethodPresetId:preset.id,publicNotes:{['a'.repeat(64)]:[{text:'原说明',atUtc:when}]},version:'old'};
 const ctx={s:{bankMeta:structuredClone(prior)},loaded:{packId:'test',version:'new',revision:'new',manifestSha256:'hash',integrity:{okCount:1,total:1},manifest:{}},B:{lastLoadedAtUtc:when}};
 runInNewContext(code.slice(a,b),ctx);
 assert.deepEqual(ctx.s.bankMeta.introExposures,prior.introExposures);assert.equal(ctx.s.bankMeta.defaultMethodPresetId,preset.id);assert.deepEqual(ctx.s.bankMeta.publicNotes,prior.publicNotes);assert.equal(ctx.s.bankMeta.version,'new');
});
