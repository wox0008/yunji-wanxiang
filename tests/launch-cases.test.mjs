import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {checkPublication} from '../scripts/publication.mjs';
import {fileURLToPath} from 'node:url';

const root=new URL('../',import.meta.url);
const pack=new URL('bank/practice-delivery-r96/v3.3.0-launch.1/',root);
const read=n=>JSON.parse(fs.readFileSync(new URL(n,pack),'utf8'));
const cards=read('cards.json').cards,cases=read('cases.json').cases,manifest=read('manifest.json');
const sha=v=>createHash('sha256').update(v).digest('hex');
const stable=v=>JSON.stringify(sort(v));
const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v;

test('首发十案五十题的结构、分母和未决状态一致',()=>{
  assert.equal(cases.length,10);assert.equal(cards.length,50);
  assert.equal(new Set(cards.map(c=>c.cardId)).size,50);
  for(const ca of cases){
    const group=cards.filter(c=>c.caseId===ca.caseId);
    assert.equal(group.length,5);assert.equal(group.filter(c=>c.mode==='ANALYSIS').length,1);
    assert.deepEqual(group.map(c=>c.evaluableDimensions[0]),['介入时机','求财','谋事','经营是否顺利','终局']);
    assert.ok(group.every(c=>c.subjectRef===ca.subjectRef&&c.eventRef===ca.eventRef));
  }
  const binary=cards.filter(c=>c.mode==='BINARY');assert.equal(binary.length,40);
  assert.equal(binary.filter(c=>c.label.status==='RESOLVED').length,37);
  assert.deepEqual(binary.filter(c=>c.label.status==='UNKNOWN').map(c=>c.cardId),['TE-01::wealth','TE-03::wealth','TE-04::wealth']);
  assert.deepEqual(manifest.counts.labelStatus,{UNKNOWN:13,RESOLVED:37});
  assert.equal(manifest.empiricalValidity,'NOT_ESTABLISHED');
});

test('六个原案的完整题意合同、标签与期限保持，新题使用新编号',()=>{
  const saved=read('preserved-contracts.json');assert.equal(saved.cards.length,30);
  for(const r of saved.cards){
    const c=cards.find(c=>c.cardId===r.cardId);assert.ok(c);
    const contract=Object.fromEntries(saved.contractKeys.filter(k=>Object.hasOwn(c,k)).map(k=>[k,c[k]]));
    assert.equal(sha(stable(contract)),r.contractSha256,r.cardId);
  }
  assert.equal(cards.filter(c=>c.cardId.startsWith('TE-LAUNCH-')).length,20);
});

test('背景来源早于资料切点，结果来源保持在揭晓字段，未补造历史起卦',()=>{
  for(const c of cards){
    assert.ok(c.target.startDate<=c.target.endDate,c.cardId);
    for(const s of c.inputSources){assert.ok(s.publishedDate<c.cutoffDate,c.cardId);assert.match(s.url,/^https:\/\//);}
    assert.equal(c.askedAtUtc,null);assert.equal(c.chartInput,null);assert.equal(c.machineAnswer,null);
    assert.equal(c.timeSemantics.judgmentAtUtc,null);assert.equal(c.condition,'CURRENT_CAST');
    assert.equal(c.excludedFromMethodAccuracy,true);
    for(const field of ['label','labelBasis','outcomeEvidence','reference'])
      if(Object.hasOwn(c,field))assert.ok(c.spoilerFields.includes(field),c.cardId+' / '+field);
    assert.ok(!c.inputSources.some(s=>s.url===c.outcomeEvidence.url)||c.mode==='ANALYSIS',c.cardId);
    assert.equal(c.questionIdentity.practiceQuestionSha256,sha(c.practiceQuestion));
  }
  const netflix=cards.find(c=>c.cardId==='TE-LAUNCH-NETFLIX::milestone');
  assert.equal(netflix.label.value,'NO');assert.equal(netflix.target.endDate,'2002-12-31');
  const nvidia=cards.find(c=>c.cardId==='TE-LAUNCH-NVIDIA::operations');
  assert.equal(nvidia.label.value,'YES');assert.match(nvidia.target.caliber,/as reported/);
  assert.match(nvidia.target.caliber,/SFAS 123/);
});

test('所有包内文件均有匹配哈希，终局表与封存分组引用真实题号',()=>{
  const lines=fs.readFileSync(new URL('FILES.sha256',pack),'utf8').trim().split('\n');
  const listed=new Map(lines.map(line=>[line.slice(66),line.slice(0,64)]));
  for(const [name,hash]of listed)assert.equal(sha(fs.readFileSync(new URL(name,pack))),hash,name);
  for(const r of manifest.files)assert.equal(listed.get(r.path),r.sha256,r.path);
  assert.equal(listed.get('manifest.json'),sha(fs.readFileSync(new URL('manifest.json',pack))));
  const taxonomy=read('TERMINAL-TAXONOMY.json');assert.equal(taxonomy.rows.length,10);
  assert.deepEqual(taxonomy.questionTypes,{IPO:8,LIQUIDATION:2});
  assert.deepEqual(taxonomy.outcomes,{IPO:7,LIQUIDATION:3});
  for(const r of taxonomy.rows)assert.ok(cards.some(c=>c.cardId===r.cardId));
  const seal=read('SEALING-CONTRACT.json');assert.equal(seal.cohorts.EVIDENCE_BINARY.questions,37);
  assert.equal(seal.cohorts.PENDING_ACTUAL_RETURN.questions,3);assert.equal(seal.reveal.allSelectedAtOnce,true);
});

test('逐案材料范围与来源齐备，首发清单可独立公开且不带第三方原件',()=>{
  const rights=read('MATERIALS-REVIEW.json');assert.equal(rights.rows.length,10);
  assert.deepEqual(rights.thirdPartyGrantsReceived,[]);
  for(const r of rights.rows){assert.equal(r.author,'WOX');assert.equal(r.license,'CC-BY-SA-4.0');assert.equal(r.review,'CLEARED');
    for(const k of ['thirdPartyVerbatimIncluded','thirdPartyImagesIncluded','upstreamPDFIncluded','personalBirthDatabaseIncluded'])assert.equal(r[k],false);}
  const sources=read('SOURCE-REVIEW.json');assert.equal(sources.cases.length,10);
  assert.equal(sources.cases.reduce((n,c)=>n+c.assertions.length,0),50);
  const selected=new URL(fs.existsSync(new URL('publication-launch.json',root))?'publication-launch.json':'publication-manifest.json',root);
  const publication=JSON.parse(fs.readFileSync(selected,'utf8'));
  assert.deepEqual(checkPublication(fileURLToPath(root),publication),[]);
  for(const r of publication.files){
    assert.ok(!/\.(pdf|png|jpe?g|tiff|sqlite|pem)$/i.test(r.path),r.path);
    assert.ok(!r.path.includes('contest')&&!r.path.includes('v3.1.8'),r.path);
  }
});
