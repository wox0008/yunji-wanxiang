import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {checkGithubRepository} from '../scripts/github-check.mjs';

const hash=x=>createHash('sha256').update(x).digest('hex');
function fixture(root){
  const text='fixture\n';fs.writeFileSync(path.join(root,'README.md'),text);
  fs.writeFileSync(path.join(root,'publication-manifest.json'),JSON.stringify({schemaVersion:1,scope:'CURATED_CASE_DATA_ONLY_NOT_APPLICATION',files:[{path:'README.md',sha256:hash(text),review:'CLEARED',license:'CC-BY-SA-4.0',evidence:'WOX fixture'}]}));
}
test('GitHub 检查拒绝清单外文件，归档模式无需 Git，需 Git 时明确报错',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'yunji-github-check-'));
 try{
  fixture(root);assert.deepEqual(checkGithubRepository(root).problems,[]);
  assert.ok(checkGithubRepository(root,{requireGit:true}).problems.some(p=>p.code==='GIT_REQUIRED'));
  fs.writeFileSync(path.join(root,'private-note.txt'),'private fixture');
  assert.ok(checkGithubRepository(root).problems.some(p=>p.code==='UNREVIEWED_FILE'));
 }finally{fs.rmSync(root,{recursive:true});}
});

test('工作文件清洁不能掩盖暂存区旧内容或额外的跟踪文件',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'yunji-github-index-'));
 const hooks=path.join(root,'.empty-hooks');fs.mkdirSync(hooks);
 const env={...process.env,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null'};
 const git=(...args)=>execFileSync('git',['-c','core.hooksPath='+hooks,...args],{cwd:root,env,stdio:'pipe'});
 try{
  fixture(root);git('init');git('config','core.autocrlf','false');
  git('add','README.md','publication-manifest.json');fs.rmdirSync(hooks);
  assert.deepEqual(checkGithubRepository(root).problems,[]);
  fs.writeFileSync(path.join(root,'README.md'),'staged different content\n');git('add','README.md');
  fs.writeFileSync(path.join(root,'README.md'),'fixture\n');
  assert.ok(checkGithubRepository(root).problems.some(p=>p.code==='INDEX_HASH_MISMATCH'));
  git('add','README.md');fs.writeFileSync(path.join(root,'unapproved.txt'),'fixture');git('add','unapproved.txt');
  fs.unlinkSync(path.join(root,'unapproved.txt'));
  assert.ok(checkGithubRepository(root).problems.some(p=>p.code==='UNREVIEWED_TRACKED_FILE'));
 }finally{fs.rmSync(root,{recursive:true});}
});

test('发布检查核对实际 HEAD，拒绝只暂存未提交的修复和 HEAD 中额外文件',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'yunji-github-head-'));
 const hooks=path.join(root,'.empty-hooks');fs.mkdirSync(hooks);
 const env={...process.env,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null'};
 const git=(...args)=>execFileSync('git',['-c','core.hooksPath='+hooks,'-c','commit.gpgsign=false',...args],{cwd:root,env,stdio:'pipe'});
 try{
  fixture(root);git('init');git('config','core.autocrlf','false');
  git('config','user.name','WOX release fixture');git('config','user.email','fixture@example.invalid');
  git('add','README.md','publication-manifest.json');fs.rmdirSync(hooks);
  assert.ok(checkGithubRepository(root,{requireHead:true}).problems.some(p=>p.code==='HEAD_MISSING'));
  git('commit','-m','Initial fixture');
  assert.deepEqual(checkGithubRepository(root,{requireHead:true}).problems,[]);
  const text='reviewed correction\n';fs.writeFileSync(path.join(root,'README.md'),text);
  const m=JSON.parse(fs.readFileSync(path.join(root,'publication-manifest.json'),'utf8'));
  m.files[0].sha256=hash(text);fs.writeFileSync(path.join(root,'publication-manifest.json'),JSON.stringify(m));
  git('add','README.md','publication-manifest.json');
  assert.deepEqual(checkGithubRepository(root).problems,[]);
  assert.ok(checkGithubRepository(root,{requireHead:true}).problems.some(p=>p.code==='HEAD_HASH_MISMATCH'));
  git('commit','-m','Reviewed correction');
  assert.deepEqual(checkGithubRepository(root,{requireHead:true}).problems,[]);
  fs.writeFileSync(path.join(root,'unapproved.txt'),'fixture');git('add','unapproved.txt');git('commit','-m','Unreviewed fixture');
  git('rm','unapproved.txt');
  assert.deepEqual(checkGithubRepository(root).problems,[]);
  assert.ok(checkGithubRepository(root,{requireHead:true}).problems.some(p=>p.code==='UNREVIEWED_HEAD_FILE'));
  git('commit','-m','Remove unreviewed fixture');
  assert.deepEqual(checkGithubRepository(root,{requireHead:true}).problems,[]);
 }finally{fs.rmSync(root,{recursive:true});}
});

test('核对固定仓库时不受调用者遗留的 GIT_INDEX_FILE 干扰',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'yunji-github-bound-index-'));
 const hooks=path.join(root,'.empty-hooks');fs.mkdirSync(hooks);
 const env={...process.env,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null'};
 const git=(...args)=>execFileSync('git',['-c','core.hooksPath='+hooks,...args],{cwd:root,env,stdio:'pipe'});
 const previous=process.env.GIT_INDEX_FILE;
 try{
  fixture(root);git('init');git('config','core.autocrlf','false');git('add','README.md','publication-manifest.json');fs.rmdirSync(hooks);
  process.env.GIT_INDEX_FILE=path.join(root,'.git','foreign-index');
  assert.deepEqual(checkGithubRepository(root).problems,[]);
 }finally{
  if(previous===undefined)delete process.env.GIT_INDEX_FILE;else process.env.GIT_INDEX_FILE=previous;
  fs.rmSync(root,{recursive:true});
 }
});
