import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workbookSpec} from '../core/reference-workbooks.mjs';
import { civilStamp, validateBookBackup, followUpsOnly, freeSettlementReview,
  resolveReviewRecord, DRILLS, drillLesson, followUpTimeline, availableForReading }
  from '../core/case-tools.mjs';
const rec={kind:'real',truth:'YES',castTimeUtc:'2026-11-08T03:00:00Z',sealedAtUtc:'2026-11-10T08:30:22Z',windowEnd:'2026-11-12'};
test('同一东八区时间戳同时确定日期和时分秒',()=>{
  assert.equal(civilStamp('2026-11-10T15:59:59.000Z'),'2026-11-10 23:59:59');
  assert.equal(civilStamp('2026-11-10T16:00:01.000Z'),'2026-11-11 00:00:01');
  assert.equal(civilStamp('invalid'),'');
});

test('整本导入接受旧格式和未起盘草稿，并在写入前拒绝无效结构',()=>{
  const draft={id:'P12',status:'casting',questionText:'会收到回函吗？'};
  const book={records:[draft]};
  assert.equal(validateBookBackup(book),book);
  assert.throws(()=>validateBookBackup({...book,openResolutions:{invalid:true}}),/openResolutions/);
  assert.throws(()=>validateBookBackup({...book,bankDrafts:JSON.parse('{"__proto__":{}}')}),/bankDrafts/);
  assert.throws(()=>validateBookBackup({records:[{...draft,id:"P1' onclick='invalid"}]}),/原断记录/);
});

test('同一原断的未提交回访不制造原断冲突',()=>{
  const record={id:'P2',sealHash:'legacy-seal',reading:{answer:'YES',text:'依据'}};
  assert.equal(followUpsOnly(record,{...record,followUpDraft:{text:'正在记录进展'}}),true);
  assert.equal(followUpsOnly(record,{...record,reading:{answer:'NO'}}),false);
});

test('清空自由练盘只移除自由记录，时事待验原断和题库原断保留',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {runInNewContext}=await import('node:vm');
  const {commitState}=await import('../core/prospective.mjs');
  const source=await readFile(new URL('../app.mjs', import.meta.url),'utf8');
  const start=source.indexOf('function resetAll()');
  const end=source.indexOf('\n\ndocument.addEventListener',start);
  assert.ok(start>=0 && end>start);
  const open={id:'P4',recordScope:'OPEN_CASE',sealHash:'open-unchanged'};
  const other={id:'P5',recordScope:'FREE',sealHash:'free-unchanged'};
  const bank={recordId:'BR-4'};
  const local={seq:5,records:[open,other],bankRecords:[bank]};
  const dialogs=[];
  const scope={S:local,commitState,confirm:()=>true,save:()=>true,go:()=>{},toast:value=>dialogs.push(value)};
  runInNewContext(source.slice(start,end)+'\nresetAll();',scope);
  assert.deepEqual(Array.from(local.records),[open]);
  assert.deepEqual(local.bankRecords,[bank]);
  assert.equal(local.seq,5);
  assert.deepEqual(dialogs,[]);
});

test('日期未核、事后封存、已核期内分别判定',()=>{
  assert.equal(freeSettlementReview(rec).state,'PENDING');
  assert.equal(freeSettlementReview({...rec,truthDate:'2026-11-09'}).state,'REVIEW');
  assert.equal(freeSettlementReview({...rec,truthDate:'2026-11-10'}).state,'PENDING');
  assert.equal(freeSettlementReview({...rec,truthDate:'2026-11-10',truthTime:'16:30'}).state,'PENDING');
  assert.equal(freeSettlementReview({...rec,truthDate:'2026-11-10',truthTime:'16:31'}),null);
  assert.equal(freeSettlementReview({...rec,truthDate:'2026-11-12'}),null);
  assert.equal(freeSettlementReview({...rec,truthDate:'2026-11-13'}).state,'PENDING');
  assert.equal(freeSettlementReview({...rec,truth:'NO',sealedAtUtc:'2026-11-13T00:00:00Z'}).state,'REVIEW');
  assert.equal(freeSettlementReview({...rec,kind:'blind'}),null);
});

test('题目期限拒绝日历自动进位，缺失期限保持未核',async()=>{
  const {freeDeadline}=await import('../core/case-tools.mjs');
  assert.ok(Number.isNaN(freeDeadline({windowEnd:'2027-02-29'})));
  assert.equal(freeDeadline({windowEnd:'2028-02-29'}),Date.parse('2028-02-29T23:59:59+08:00'));
  assert.ok(Number.isNaN(freeDeadline({windowEnd:null})));
});

test('已核的重复钟时可选对应 UTC，夏令时跳时不能补造',async()=>{
  const {zonedBirthInstant}=await import('../core/prospective.mjs');
  const zone='America/New_York';
  assert.throws(()=>zonedBirthInstant('1990-10-28','01:30',zone),/重复/);
  assert.equal(zonedBirthInstant('1990-10-28','01:30',zone,-240).instant.toISOString(),'1990-10-28T05:30:00.000Z');
  assert.equal(zonedBirthInstant('1990-10-28','01:30',zone,-300).instant.toISOString(),'1990-10-28T06:30:00.000Z');
  assert.throws(()=>zonedBirthInstant('1990-10-28','01:30',zone,-360),/偏移/);
  assert.throws(()=>zonedBirthInstant('1990-04-01','02:30',zone,-300),/不存在/);
});
test('日历以原编号和指纹定位，歧义不打开错误原断',()=>{
  const original={...rec,id:'P1',sealHash:'a'.repeat(64)};
  const other={...rec,id:'P1',sealHash:'b'.repeat(64)};
  const copy={...original,id:'P1-IMP-1'};
  const tag=original.sealHash.slice(0,20);
  assert.equal(resolveReviewRecord([other,copy],'P1',tag),copy);
  assert.equal(resolveReviewRecord([original,copy],'P1',tag),original);
  assert.equal(resolveReviewRecord([other,copy,{...copy,id:'P1-IMP-2'}],'P1',tag),null);
  assert.equal(resolveReviewRecord([copy],'P3',tag),null);
});
test('生成盘面校验不影响用户所写的文本',()=>{
  const row={...rec,id:'P2',status:'done',questionText:'条件为 a < b？',reading:{answer:'YES',text:'引用「<html>」作为研究材料'}};
  assert.doesNotThrow(()=>validateBookBackup({records:[row]}));
  assert.throws(()=>validateBookBackup({records:[{...row,chart:{ben:{name:'<img>'}}}]}),/无效标记/);
  assert.throws(()=>validateBookBackup({records:[{...row,chart:{},chartKind:'liuyao',fp:{effective:{},terms:{},year:{},month:{},day:{},hour:{}}}]}),/六爻盘结构/);
  assert.throws(()=>validateBookBackup({bankRecords:[{chartSnapshot:{A:{value:'<img>'}}}]}),/题库盘面/);
});

const day=n=>'2026-11-'+n+'T09:00:00.000Z';
const a={id:'P1',groupId:'P1',school:'六爻',sealedAtUtc:day(10),sealHash:'same',castTimeUtc:day(10),
  knownAtAsk:'签约尚待审批',reading:{answer:'YES',text:'原断甲'},
  followUps:[{atUtc:day(11),text:'审批补件',source:'https://example.org/approval'},{atUtc:day(14),text:'收到通知'}]};
const b={id:'P2',groupId:'P1',school:'奇门',castTimeUtc:day(12),sealedAtUtc:day(12),reading:{answer:'NO'}};
const c={id:'P3',groupId:'P1',school:'六爻',castTimeUtc:day(13),sealedAtUtc:day(13),reading:{answer:'NO',text:'原断乙'}};
test('逐题提示完整并以所属题包和确切题目识别',()=>{
  const read=p=>JSON.parse(readFileSync(new URL('../bank/practice-delivery-r96/'+p,import.meta.url)));
  const packs=new Map(read('CANDIDATES.json').packs.map(p=>[p.version,new Set(read(p.path+'cards.json').cards.map(c=>c.cardId))]));
  assert.deepEqual(DRILLS.map(d=>d.key),['wealth','event','timing','fusion']);
  for(const drill of DRILLS){
    assert.ok(drill.ids.length);
    for(const id of drill.ids)assert.ok(drill.version==='classic' ? workbookSpec(id) : packs.get(drill.version)?.has(id),id);
  }
  for (const drill of DRILLS) for(const id of drill.ids) {
    const item=drillLesson(id,drill.version);
    assert.ok(item?.goal && item.rule && item.pitfall && item.material && item.skills.length);
    assert.equal(drillLesson(id,'OLD'),null);
    assert.doesNotMatch(JSON.stringify(item),/"(?:truth|score|answer)"\s*:/);
  }
  assert.equal(drillLesson('not-a-card','v3.2.2'),null);
});
test('时间线隔离门派，按起盘时点回看可知信息',()=>{
  const available=availableForReading([a,b,c],c);
  assert.deepEqual(available,[{recordId:'P1',text:'审批补件',atUtc:day(11),source:'https://example.org/approval'}]);
  const rows=followUpTimeline([a,b,c],a).filter(x=>x.kind==='original');
  assert.equal(rows[0].known,'签约尚待审批');
  assert.equal(rows[0].basis,'原断甲');
  assert.equal(rows[1].previousAnswer,null);
  assert.equal(rows[2].previousAnswer,'YES');
  assert.deepEqual(rows[2].updates,available);
});
test('同一原断的回访可合并，改写原断仍走冲突分支',()=>{
  const copy={...a,followUps:[{atUtc:day(15),text:'结果录入'}],followUpDay:'2026-11-17'};
  assert.equal(followUpsOnly(a,copy),true);
  assert.equal(followUpsOnly(a,{...copy,reading:{answer:'NO'}}),false);
  assert.equal(followUpsOnly(a,{...copy,sealHash:'other'}),false);
});
