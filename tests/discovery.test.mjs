import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {prepareDiscovery} from '../scripts/prepare-discovery.mjs';

test('未指定可公开的 HTTPS 根地址时，不写搜索配置',()=>{
 for(const base of ['http://localhost:4173/','https://example.test/?access=abc','https://a:b@example.test/','https://example.test/#x','https://example.test/app.html'])
  assert.throws(()=>prepareDiscovery('/does-not-exist',base),/PUBLIC_BASE_REQUIRED/);
});
test('搜索配置支持子路径，重复运行一致，且只列公开静态页',()=>{
 const root=fs.mkdtempSync(path.join(tmpdir(),'yunji-discovery-'));
 fs.mkdirSync(path.join(root,'intro/assets'),{recursive:true});
 const names=['index','en','cases','cases-en','guide','guide-en','example','example-en'];
 for(const n of names)fs.writeFileSync(path.join(root,'intro',n+'.html'),'<meta name="robots" content="noindex,follow">\n<!-- PUBLIC_DISCOVERY_URLS -->');
 fs.writeFileSync(path.join(root,'intro/assets/share.png'),'fixture');
 try{
  prepareDiscovery(root,'https://example.test/yunji/');
  const first=fs.readFileSync(path.join(root,'intro/en.html'),'utf8');
  assert.match(first,/https:\/\/example.test\/yunji\/intro\/en.html/);
  assert.match(first,/content="index,follow"/);
  assert.match(first,/https:\/\/example.test\/yunji\/intro\/assets\/share.png/);
  const sitemap=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
  assert.equal((sitemap.match(/<loc>/g)||[]).length,8);
  assert.doesNotMatch(sitemap,/entry=|review=|localhost/);
  assert.equal(fs.existsSync(path.join(root,'robots.txt')),false,'A subpath cannot install a site-wide robots file');
  prepareDiscovery(root,'https://example.test/yunji/');
  assert.equal(fs.readFileSync(path.join(root,'intro/en.html'),'utf8'),first);
 }finally{fs.rmSync(root,{recursive:true});}
});
