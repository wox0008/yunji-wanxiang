import test from 'node:test';
import assert from 'node:assert/strict';
import {publicEntryLink,sharedStudyCard} from '../core/share-privacy.mjs';
import {calendarEvent} from '../core/case-tools.mjs';
test('分享网址不继承查询、片段、访问码或私密入口',()=>{
  assert.equal(publicEntryLink('https://public.example/app/?utm_source=PRIVATE#draft',{study:'2026-11-09',token:'PRIVATE'}),'https://public.example/app/?study=2026-11-09');
  for(const u of ['https://public.example/?sharecode=PRIVATE','https://u:p@example.com/','http://localhost:4173/','javascript:alert(1)'])assert.equal(publicEntryLink(u,{study:'2026-11-09'}),null);
  const ics=calendarEvent({id:'test',day:'2026-12-01',url:null});
  assert.ok(ics.includes('SUMMARY:云笈万象'));assert.ok(!ics.includes('URL:'));
});
test('分享默认隐藏所有私人自由文本，明确选中后才附上，不改变原断',()=>{
  const card={id:'WB-test',author:'PRIVATE_NAME',reflection:'PRIVATE_JOURNAL',privateNewField:'PRIVATE_NEW',responses:{Q1:{choice:'A',basis:'PRIVATE_BASIS',boardNote:'PRIVATE_NOTE',timing:'PRIVATE_TIMING'}}};
  const snapshot=JSON.stringify(card),result=sharedStudyCard(card);
  assert.ok(!JSON.stringify(result).includes('PRIVATE'));assert.equal(result.responses.Q1.choice,'A');
  assert.equal(sharedStudyCard(card,{author:true}).author,'PRIVATE_NAME');
  assert.equal(sharedStudyCard(card,{annotations:true}).responses.Q1.basis,'PRIVATE_BASIS');
  assert.equal(JSON.stringify(card),snapshot);
});
