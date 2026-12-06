import test from 'node:test';
import assert from 'node:assert/strict';
import {hanCount} from '../core/hex-input.mjs';
import {sealFreeOriginal,sealBankOriginal,sealBankReveal,verifyBookSeals,verifyFreeSeal,verifyBankSeal,hashContent,mergeBankReview,bankBatchRecords,bankRecordForDraft} from '../core/record-integrity.mjs';
import {freeQuestionKey,projectFreeResults,recordQuestionOutcome,mergeQuestionOutcomes} from '../core/free-results.mjs';
import {freeProgressOnly} from '../core/case-tools.mjs';
import {firstFreeReadings} from '../core/prospective.mjs';

const q={id:'P1',caseId:'SELF-P1',groupId:'P1',kind:'real',school:'六爻',method:'manual',status:'waiting',
  questionText:'仅判断十二月底前首款是否到账',questionType:'OWNED_OR_DUE_RECEIVABLE_RECEIPT',windowEnd:'2026-12-31',
  reading:{answer:'YES',text:'合成依据'},castTimeUtc:'2026-11-10T09:00:00Z',sealedAtUtc:'2026-11-10T09:01:00Z',sealedViewDate:null,chart:{moving:[1]}};

test('封存绑定题意、截止日、盘面和读法，允许回访与同一原件另存',async()=>{
  const sealed={...q,...await sealFreeOriginal(q)};
  assert.equal(await verifyFreeSeal(sealed),'VERIFIED');
  for(const delta of [{questionText:'仅签约'},{windowEnd:'2027-12-31'},{questionType:'PERSONAL_PLANNED_PURSUIT'},
    {reading:{answer:'NO'}},{chart:{moving:[2]}},{sealedViewDate:'2027-01-02'},{baziInput:{longitudeDeg:37}}]) {
    await assert.rejects(()=>verifyBookSeals({records:[{...sealed,...delta}]}),/内容指纹不匹配/);
  }
  const copy={...sealed,id:'P1-IMP-local',groupId:'P1-IMP-local',importedAsDuplicate:true,status:'done',followUps:[{text:'合成回访'}]};
  assert.equal(await verifyFreeSeal(copy),'VERIFIED');
});

test('旧封存按当年载荷校验且不冒充完整绑定；原断或原盘改动时拒绝',async()=>{
  const r={...q,chartHash:await hashContent(JSON.stringify(q.chart)),followUpsAtCast:[]};
  r.sealHash=await hashContent(JSON.stringify({caseId:r.caseId,school:r.school,method:r.method,chartHash:r.chartHash,
    reading:r.reading,sealedAtUtc:r.sealedAtUtc,sealedViewDate:null,followUpsAtCast:[],questionSnapshot:null,natalReference:null,birth:null}));
  assert.equal(await verifyFreeSeal(r),'LEGACY_PARTIAL');
  assert.equal(await verifyFreeSeal({...r,reading:{...r.reading,answer:'NO'}}),'MISMATCH');
  assert.equal(await verifyFreeSeal({...r,chart:{moving:[2]}}),'MISMATCH');
});

test('题库封存不覆盖；揭晓和复盘可以追加，原判断变化必须另存',async()=>{
  const original={recordId:'BR-1',caseId:'Q',cardId:'Q::x',value:'YES',methodJudgments:[{judgment:'YES',basis:'甲'}],
    answerReveal:{state:'PENDING'},score:{state:'PENDING_REVEAL'},
    sealedBatch:{sealedAtUtc:q.sealedAtUtc,answers:[{value:'YES'}],fusionAttempts:[]}};
  Object.assign(original,await sealBankOriginal(original));
  const reviewed={...original,review:{note:'复盘'},methodJudgments:[...original.methodJudgments,{judgment:'NO',postReveal:true}]};
  assert.equal(await verifyBankSeal(reviewed),'VERIFIED');
  assert.equal(mergeBankReview(original,reviewed,'import').kind,'REVIEW');
  assert.equal(mergeBankReview(original,{...reviewed,value:'NO'},'import').kind,'COPY');
  assert.equal(await verifyBankSeal({...reviewed,value:'NO'}),'MISMATCH');
  const revealed={...reviewed,score:{state:'CORRECT'},sealedBatch:{...reviewed.sealedBatch,answers:[{value:'YES',labelSnapshot:{value:'YES'}}]}};
  revealed.answerReveal=await sealBankReveal(revealed,'2026-11-10T09:02:00Z');
  assert.equal(await verifyBankSeal(revealed),'VERIFIED');
  assert.equal(await verifyBankSeal({...revealed,score:{state:'WRONG'}}),'MISMATCH');
  const merged=mergeBankReview(original,revealed,'import');
  assert.equal(merged.kind,'REVIEW');
  assert.equal(await verifyBankSeal({...original,...merged.patch}),'VERIFIED');
  assert.ok(merged.patch.methodJudgments.some(m=>m.postReveal));
  for(const delta of [{answerReveal:null},{answerReveal:{state:'UNKNOWN'}},{score:{state:'PENDING_REVEAL',labelValue:'YES'}},
    {revision:{currentLabel:'YES'}},{sealedBatch:{...original.sealedBatch,answers:[{value:'YES',labelSnapshot:{value:'YES'}}]}}]){
    assert.equal(await verifyBankSeal({...original,...delta}),'MISMATCH');
  }
  const badDate={...revealed,answerReveal:await sealBankReveal(revealed,undefined)};
  assert.equal(await verifyBankSeal(badDate),'MISMATCH');
});

test('同题多法共享结局；旧案相反结局待核，核定后只有一个事件',()=>{
  const a={...q,truth:'YES',truthDate:'2026-11-22',status:'done'};
  const b={...q,id:'P2',school:'奇门',reading:{answer:'NO',text:'合成依据乙'},truth:'NO',status:'done'};
  assert.ok(projectFreeResults([a,b]).every(x=>x.status==='waiting'&&x.settlementConflict));
  recordQuestionOutcome(a,{truth:'YES',date:'2026-11-22',source:'合成证据',recordedAtUtc:'2027-01-02T09:00:00Z'});
  const originals=firstFreeReadings(projectFreeResults([a,b]));
  assert.deepEqual(originals.map(x=>x.truth),['YES','YES']);
  assert.equal(new Set(originals.map(freeQuestionKey)).size,1);
  assert.equal(originals.filter(x=>x.reading.answer===x.truth).length,1);
  assert.equal(b.truth,'NO','historical row remains intact');
  const unrelated={...b,questionText:'只问签约'};
  assert.equal(projectFreeResults([a,unrelated])[1].truth,'NO');
});

test('梅花字数仅按汉字 Unicode 码点计数',()=>{
  assert.equal(hanCount('abc123。🐱'),0);
  assert.equal(hanCount('甲𠮷 乙Ａ2。'),3);
});

test('跨设备只合并同一原断的回访和结局，旧结局和同刻冲突都保留',async()=>{
  const original={...q,...await sealFreeOriginal(q),truth:'NO',status:'done',truthSource:{ref:'旧凭证'}};
  const a={...original,groupId:undefined,truth:undefined,status:'waiting'};
  recordQuestionOutcome(a,{truth:'YES',date:'2026-11-22',source:'合成到账',recordedAtUtc:'2027-01-02T09:00:00Z'});
  assert.equal(freeProgressOnly(original,a),true);
  assert.equal(freeProgressOnly(original,{...a,reading:{answer:'NO'}}),false);
  mergeQuestionOutcomes(original,a);
  mergeQuestionOutcomes(original,a);
  assert.equal(original.resolutionHistory.length,2);
  assert.equal(original.resolutionHistory[0].scope,'LEGACY');
  assert.equal(projectFreeResults([original])[0].truth,'YES');
  const b={...a,resolutionHistory:[]};
  recordQuestionOutcome(b,{truth:'NO',date:null,source:'合成另一记录',recordedAtUtc:'2027-01-02T17:00:00+08:00'});
  mergeQuestionOutcomes(original,b);
  assert.equal(projectFreeResults([original])[0].settlementConflict,true);
  recordQuestionOutcome(original,{truth:'YES',date:'2026-11-22',source:'合成核定',recordedAtUtc:'2027-01-02T09:30:00Z'});
  mergeQuestionOutcomes(original,a);
  assert.equal(projectFreeResults([original])[0].truthSource.ref,'合成核定');
  assert.equal(await verifyFreeSeal(original),'VERIFIED');
});

test('旧案卷编号撞上时只恢复条件一致且唯一的封存关联',()=>{
  const pack={packId:'P',version:'v1'};
  const at='2026-11-11T00:00:00Z';
  const batch={status:'SEALED',batchId:'B',caseId:'Q',packId:'P',packVersion:'v1',sealedAtUtc:at,selectedCardIds:['Q-a'],recordIds:['BR-0001']};
  const local={recordId:'BR-0001',cardId:'Q-b',caseId:'Q',caseBatchId:'A',pack};
  const copy={...local,recordId:'BR-0001-IMP-copy',cardId:'Q-a',caseBatchId:'B',sealedBatch:{batchId:'B',sealedAtUtc:at}};
  const draft={cardId:'Q-a',packId:'P',packVersion:'v1',caseBatchId:'B',submittedRecordId:local.recordId};
  assert.equal(bankBatchRecords(batch,[local]),null);
  assert.deepEqual(bankBatchRecords(batch,[local,copy]),[copy]);
  assert.equal(bankRecordForDraft(draft,[local,copy]),copy);
  assert.equal(bankBatchRecords(batch,[local,copy,{...copy,recordId:'BR-0001-IMP-other'}]),null);
  assert.equal(bankRecordForDraft({...draft,packVersion:'v2'},[local,copy]),null);
});
