// WOX — AGPL-3.0-only. Check the exact release, including the Git index.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {checkPublication} from './publication.mjs';

const ignoredDirs=new Set(['.git','node_modules','.cache','coverage']);
const hash=content=>createHash('sha256').update(content).digest('hex');
function git(root,args){
  const env={...process.env,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null',GIT_TERMINAL_PROMPT:'0',GIT_OPTIONAL_LOCKS:'0',GIT_NO_REPLACE_OBJECTS:'1'};
  for(const key of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES'])delete env[key];
  const result=spawnSync('git',['-C',root,...args],{encoding:null,maxBuffer:20*1024*1024,
    env});
  if(result.error||result.status!==0)throw Error('GIT_READ_FAILED');
  return result.stdout;
}
export function checkGithubRepository(root,{requireGit=false,requireHead=false}={}){
  const base=fs.realpathSync(root),problems=[];let manifest,manifestBytes;
  try{manifestBytes=fs.readFileSync(path.join(base,'publication-manifest.json'));manifest=JSON.parse(manifestBytes.toString('utf8'));}
  catch{return {mode:'UNKNOWN',problems:[{path:'publication-manifest.json',code:'INVALID_MANIFEST'}]};}
  problems.push(...checkPublication(base,manifest));
  if(!Array.isArray(manifest.files))return {mode:'UNKNOWN',problems};
  const allowed=new Set([...manifest.files.map(r=>r.path),'publication-manifest.json']);
  function walk(directory){
    for(const item of fs.readdirSync(directory,{withFileTypes:true})){
      if(item.name==='.DS_Store'||(directory===base&&item.name==='.git'))continue;
      const file=path.join(directory,item.name),name=path.relative(base,file).split(path.sep).join('/');
      if(item.isSymbolicLink()){problems.push({path:name,code:'SYMLINK'});continue;}
      if(item.isDirectory()){if(!ignoredDirs.has(item.name))walk(file);continue;}
      if(!allowed.has(name))problems.push({path:name,code:'UNREVIEWED_FILE'});
    }
  }
  walk(base);
  const hasGit=fs.existsSync(path.join(base,'.git'));
  if(!hasGit){if(requireGit||requireHead)problems.push({path:'.git',code:'GIT_REQUIRED'});return {mode:'ARCHIVE',files:allowed.size,problems};}
  let commit;
  try{
    const top=fs.realpathSync(git(base,['rev-parse','--show-toplevel']).toString('utf8').trim());
    if(top!==base)throw Error('GIT_ROOT_MISMATCH');
    const names=git(base,['ls-files','-z']).toString('utf8').split('\0').filter(Boolean);
    const indexed=new Set(names);
    for(const name of names)if(!allowed.has(name))problems.push({path:name,code:'UNREVIEWED_TRACKED_FILE'});
    for(const name of allowed)if(!indexed.has(name))problems.push({path:name,code:'NOT_TRACKED'});
    for(const row of manifest.files){
      if(!indexed.has(row.path))continue;
      const bytes=git(base,['cat-file','blob',':'+row.path]);
      if(hash(bytes)!==row.sha256)problems.push({path:row.path,code:'INDEX_HASH_MISMATCH'});
    }
    if(indexed.has('publication-manifest.json')&&
        !git(base,['cat-file','blob',':publication-manifest.json']).equals(manifestBytes))
      problems.push({path:'publication-manifest.json',code:'INDEX_MANIFEST_DRIFT'});
    if(requireHead){
      try{commit=git(base,['rev-parse','--verify','HEAD']).toString('utf8').trim();}
      catch{problems.push({path:'.git',code:'HEAD_MISSING'});}
      if(commit){
        const committed=new Set(git(base,['ls-tree','-rz','--name-only','--full-tree',commit]).toString('utf8').split('\0').filter(Boolean));
        for(const name of committed)if(!allowed.has(name))problems.push({path:name,code:'UNREVIEWED_HEAD_FILE'});
        for(const name of allowed)if(!committed.has(name))problems.push({path:name,code:'NOT_COMMITTED'});
        for(const row of manifest.files){
          if(committed.has(row.path)&&hash(git(base,['cat-file','blob',commit+':'+row.path]))!==row.sha256)
            problems.push({path:row.path,code:'HEAD_HASH_MISMATCH'});
        }
        if(committed.has('publication-manifest.json')&&!git(base,['cat-file','blob',commit+':publication-manifest.json']).equals(manifestBytes))
          problems.push({path:'publication-manifest.json',code:'HEAD_MANIFEST_DRIFT'});
      }
    }
  }catch(error){problems.push({path:'.git',code:error.message});}
  return {mode:requireHead?'GIT_WORKTREE_INDEX_AND_HEAD':'GIT_WORKTREE_AND_INDEX',commit,files:allowed.size,problems};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  try{
    const args=process.argv.slice(2);if(args.some(a=>!['--require-git','--require-head'].includes(a)))throw Error('用法 node scripts/github-check.mjs [--require-git] [--require-head]');
    const result=checkGithubRepository(fileURLToPath(new URL('../',import.meta.url)),{requireGit:args.includes('--require-git'),requireHead:args.includes('--require-head')});
    console.log(JSON.stringify({status:result.problems.length?'NOT_READY':'READY',...result},null,2));
    process.exitCode=result.problems.length?1:0;
  }catch(error){console.error('GitHub 首发检查失败 '+error.message);process.exitCode=1;}
}
