import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {guideContent} from '../scripts/generate-guides.mjs';
import {exampleContent} from '../scripts/generate-example.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const assets=JSON.parse(fs.readFileSync(path.join(root,'scripts/intro-files.json'),'utf8'));
test('静态使用说明由当前中英文正文生成，不回退到旧版操作',()=>{
 for(const [doc,page,en] of [['USAGE.md','guide.html',false],['USAGE.en.md','guide-en.html',true]]){
  const source=fs.readFileSync(path.join(root,'docs',doc),'utf8'),html=fs.readFileSync(path.join(root,'intro',page),'utf8');
  assert.ok(html.includes(guideContent(source,en)),page+' out of date; run npm run docs:generate');
 }
});
test('每个静态页面及图像均在精确清单，内部链接和锚点都有目标',()=>{
 let links=0;
 for(const file of assets){
  assert.ok(file.startsWith('intro/')&&!file.includes('..')&&fs.statSync(path.join(root,file)).isFile(),file);
  if(!file.endsWith('.html'))continue;
  const html=fs.readFileSync(path.join(root,file),'utf8');
  assert.match(html,/class="app-return" href="\.\.\/index.html(?:\?demo=(?:classic-stock|google-ipo))?"/);
  if(/data-demo=/.test(html)){
   assert.match(html,/script-src 'self'/);
   assert.deepEqual([...html.matchAll(/<script[^>]*>[\s\S]*?<\/script>/g)].map(m=>m[0]),['<script type="module" src="assets/demo-exposure.mjs"></script>']);
  }else {assert.match(html,/script-src 'none'/);assert.doesNotMatch(html,/<script\b/);}
  for(const [,raw] of html.matchAll(/(?:href|src)="([^"\n]+)"/g)){
   const u=new URL(raw,'https://local.test/'+file);
   if(u.origin!=='https://local.test')continue;
   const target=decodeURIComponent(u.pathname).slice(1);
   assert.ok(target==='index.html'||assets.includes(target),file+' -> '+target);
   assert.ok(fs.existsSync(path.join(root,target)),target);
   if(u.hash)assert.ok(fs.readFileSync(path.join(root,target),'utf8').includes('id="'+u.hash.slice(1)+'"'),file+' -> '+raw);
   links++;
  }
 }
 assert.ok(links>50);
});

test("完整示范中英文静态页与可读文档同步",()=>{for(const [doc,page] of [["WORKED_EXAMPLE.md","example.html"],["WORKED_EXAMPLE.en.md","example-en.html"]]){assert.ok(fs.readFileSync(path.join(root,"intro",page),"utf8").includes(exampleContent(fs.readFileSync(path.join(root,"docs",doc),"utf8"))));}});
