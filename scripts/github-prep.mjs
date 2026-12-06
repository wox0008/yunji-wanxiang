// WOX — AGPL-3.0-only. Local preparation only. Does not create repos or push.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {checkPublication,exportSource} from './publication.mjs';
import {checkGithubRepository} from './github-check.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const permittedTargets=new Set(['README.md','README.en.md','docs/RELEASE_NOTES.md','docs/ROADMAP.md','package.json','package-lock.json','.gitattributes','.gitignore',
  '.github/workflows/check.yml','.github/ISSUE_TEMPLATE/case.yml','.github/ISSUE_TEMPLATE/bug.yml',
  '.github/ISSUE_TEMPLATE/config.yml','.github/pull_request_template.md',
  'CONTRIBUTING.md','SECURITY.md','CITATION.cff','docs/LICENSE_SCOPE.md',
  'scripts/github-check.mjs','tests/github-check.test.mjs']);
export function prepareGithubCases(root,destination){
  const base=fs.realpathSync(root);
  const cases=JSON.parse(fs.readFileSync(path.join(base,'publication-launch.json'),'utf8'));
  if(cases.scope!=='CURATED_CASE_DATA_ONLY_NOT_APPLICATION')throw Error('UNEXPECTED_RELEASE_SCOPE');
  const templates=JSON.parse(fs.readFileSync(path.join(base,'release/github-cases/TEMPLATE-MANIFEST.json'),'utf8'));
  if(templates.schemaVersion!==1||!Array.isArray(templates.files))throw Error('INVALID_TEMPLATE_MANIFEST');
  const seen=new Set();
  for(const row of templates.files){
    if(!permittedTargets.has(row.targetPath)||seen.has(row.targetPath))throw Error('INVALID_TEMPLATE_TARGET');
    seen.add(row.targetPath);
  }
  if(seen.size!==permittedTargets.size)throw Error('TEMPLATE_MISSING');
  const union=new Map(cases.files.map(row=>[row.path,row]));
  for(const row of templates.files){
    if(union.has(row.path)&&union.get(row.path).sha256!==row.sha256)throw Error('TEMPLATE_SOURCE_CONFLICT');
    union.set(row.path,row);
  }
  const problems=checkPublication(base,{schemaVersion:1,files:[...union.values()]});
  if(problems.length)throw Error('PUBLICATION_NOT_READY '+problems.length);
  const output=exportSource(base,cases,destination);
  try{
    const rows=new Map(cases.files.map(row=>[row.path,{...row}]));
    for(const row of templates.files){
      const bytes=fs.readFileSync(path.join(base,row.path));
      if(sha(bytes)!==row.sha256)throw Error('TEMPLATE_CHANGED '+row.path);
      const target=path.join(output,row.targetPath);fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.writeFileSync(target,bytes);
      rows.set(row.targetPath,{path:row.targetPath,sha256:row.sha256,license:row.license,review:'CLEARED',
        evidence:'docs/LICENSE_SCOPE.md',adaptedFrom:row.path});
    }
    const manifest={schemaVersion:1,release:'Yunji-GitHub-Cases-2',scope:cases.scope,
      packVersion:'v3.3.0-launch.1',preparationVersion:2,
      files:[...rows.values()].sort((a,b)=>a.path.localeCompare(b.path,'en'))};
    fs.writeFileSync(path.join(output,'publication-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
    const check=checkGithubRepository(output);if(check.problems.length)throw Error('PREPARED_REPOSITORY_NOT_READY '+JSON.stringify(check.problems));
    return {status:'PREPARED',scope:cases.scope,files:check.files,output,githubCreated:false,githubPushed:false};
  }catch(error){fs.rmSync(output,{recursive:true});throw error;}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  try{
    const {values}=parseArgs({options:{out:{type:'string'}},allowPositionals:false});
    if(!values.out)throw Error('用法 node scripts/github-prep.mjs --out /absolute/new-directory');
    console.log(JSON.stringify(prepareGithubCases(fileURLToPath(new URL('../',import.meta.url)),values.out),null,2));
  }catch(error){console.error('GitHub 首发准备失败 '+error.message);process.exitCode=1;}
}
