import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createWorkbooks} from '../workbooks.mjs';
import {prepareDiscovery} from '../scripts/prepare-discovery.mjs';
import {generateExamples} from '../scripts/generate-example.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
test('介绍页已展示古例答案，新答卷与未封存旧稿均按复盘，已封存原件不改',()=>{
 const s={bankMeta:{introExposures:['classic-stock']},bankCaseBatches:{}};
 const books=createWorkbooks({getState:()=>s,save:()=>true,go:()=>{}});
 books.open('ZY-STOCK-A');const b=Object.values(s.bankCaseBatches)[0];
 assert.equal(b.attemptType,'REVIEW');assert.equal(b.known,true);
 b.attemptType='FIRST';delete b.known;b.responses={'ZY-STOCK-A-Q1':{choice:'B',basis:'原草稿'}};
 books.open('ZY-STOCK-A');assert.equal(b.attemptType,'FIRST');
 const revised=s.bankCaseBatches[b.batchId];assert.equal(revised.attemptType,'REVIEW');assert.equal(revised.responses['ZY-STOCK-A-Q1'].basis,'原草稿');
 revised.status='SEALED';revised.attemptType='FIRST';delete revised.known;revised.sealedAtUtc='2026-11-12T01:00:00Z';const frozen=JSON.stringify(revised);books.open('ZY-STOCK-A');
 assert.equal(JSON.stringify(s.bankCaseBatches[b.batchId]),frozen);
});
test('未展示示范答案的其他题仍保持首次独立作答',()=>{
 const s={bankMeta:{introExposures:['google-ipo']},bankCaseBatches:{}};
 const books=createWorkbooks({getState:()=>s,save:()=>true,go:()=>{}});books.open('ZY-STOCK-A');
 assert.equal(Object.values(s.bankCaseBatches)[0].attemptType,'FIRST');
});
test('配置公开地址后重复生成示范保留自身 canonical 和可索引状态',()=>{
 const copy=fs.mkdtempSync(path.join(tmpdir(),'yunji-discovery-cycle-'));
 fs.mkdirSync(path.join(copy,'intro/assets'),{recursive:true});fs.mkdirSync(path.join(copy,'docs'));
 try{
  for(const n of ['index','en','cases','cases-en','guide','guide-en','example','example-en'])fs.copyFileSync(path.join(root,'intro',n+'.html'),path.join(copy,'intro',n+'.html'));
  fs.copyFileSync(path.join(root,'intro/assets/share.png'),path.join(copy,'intro/assets/share.png'));
  for(const d of ['WORKED_EXAMPLE.md','WORKED_EXAMPLE.en.md'])fs.copyFileSync(path.join(root,'docs',d),path.join(copy,'docs',d));
  prepareDiscovery(copy,'https://example.test/yunji/');generateExamples(copy);generateExamples(copy);
  for(const page of ['example','example-en']){
   const h=fs.readFileSync(path.join(copy,'intro',page+'.html'),'utf8');
   assert.ok(h.includes('<link rel="canonical" href="https://example.test/yunji/intro/'+page+'.html">'));
   assert.match(h,/name="robots" content="index,follow"/);assert.ok(!h.includes('canonical" href="https://example.test/yunji/intro/cases'));
  }
 }finally{fs.rmSync(copy,{recursive:true});}
});
