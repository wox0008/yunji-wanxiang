import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {checkPublication} from '../scripts/publication.mjs';
import {prepareGithubCases} from '../scripts/github-prep.mjs';

test('GitHub 首发目录独立可核验，含根说明、锁文件、LF 规则和最小 CI',()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'yunji-github-prep-'));
  const root=path.resolve(import.meta.dirname,'..'),out=path.join(temp,'release');
  try{
    const result=prepareGithubCases(root,out);
    assert.equal(result.scope,'CURATED_CASE_DATA_ONLY_NOT_APPLICATION');
    const manifest=JSON.parse(fs.readFileSync(path.join(out,'publication-manifest.json'),'utf8'));
    assert.deepEqual(checkPublication(out,manifest),[]);
    for(const name of ['README.md','README.en.md','docs/RELEASE_NOTES.md','docs/ROADMAP.md','package.json','package-lock.json','.gitattributes','.gitignore','.github/workflows/check.yml','scripts/github-check.mjs','CONTRIBUTING.md','SECURITY.md'])assert.ok(fs.existsSync(path.join(out,name)),name);
    const readme=fs.readFileSync(path.join(out,'README.md'),'utf8');
    assert.match(readme,/10 案 50 题/);assert.match(readme,/不含完整应用/);
    assert.equal(fs.existsSync(path.join(out,'index.html')),false);
    assert.equal(fs.existsSync(path.join(out,'.git')),false);
    assert.equal(fs.existsSync(path.join(out,'build')),false);
    assert.throws(()=>prepareGithubCases(root,out),/OUTPUT_EXISTS/);
    assert.equal(fs.readFileSync(path.join(out,'README.md'),'utf8'),readme);
  }finally{fs.rmSync(temp,{recursive:true});}
});
