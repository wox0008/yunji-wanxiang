import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const licenses = new Set(['AGPL-3.0-only', 'MIT', 'CC-BY-SA-4.0', 'CC-BY-4.0',
  'CC0-1.0', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause']);
const privateFolder = /(^|\/)(?:build|professional-receipt|reports|node_modules|\.git|\.worktrees|cache|coverage|backups?)(\/|$)/i;
const privateFile = /(^|\/)(?:\.env(?:\..*)?|.*\.(?:pem|key|p12|sqlite\d?|db))$/i;
const secretContent = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|[?&]sharecode=[a-z\d_-]{16,}|\bsk-(?:proj-)?[a-z\d_-]{24,}|\bgh[pousr]_[a-z\d]{30,}|\bgithub_pat_[a-z\d_]{40,}|\b(?:AKIA|ASIA)[A-Z\d]{16}\b/i;
const privateHostPath = /\/(?:Users|home)\/[a-z\d._-]+\/(?:Documents|Desktop|Downloads|Library|\.ssh|\.codex)|[a-z]:\\Users\\[^\\]+\\/i;

// Inspect decoded JSON strings too: escaping must not conceal a private path.
function containsString(value, pattern) {
  const pending = [value], seen = new Set();
  while (pending.length) {
    const item = pending.pop();
    if (typeof item === 'string') { if (pattern.test(item)) return true; }
    else if (item && typeof item === 'object' && !seen.has(item)) {
      seen.add(item);
      for (const [key, entry] of Object.entries(item)) pending.push(key, entry);
    }
  }
  return false;
}

export function exportSource(root, manifest, destination) {
  const problems = checkPublication(root, manifest);
  if (problems.length) throw Error('PUBLICATION_NOT_READY ' + problems.length);
  const base = fs.realpathSync(root);
  const output = path.resolve(destination);
  if (!path.isAbsolute(destination) || output === base || output.startsWith(base + path.sep) ||
      fs.realpathSync(path.dirname(output)) !== path.dirname(output)) throw Error('INVALID_OUTPUT');
  if (fs.existsSync(output)) throw Error('OUTPUT_EXISTS');
  // Exclusive creation protects an existing output, including one created concurrently.
  fs.mkdirSync(output);
  try {
    for (const row of manifest.files) {
      const content = fs.readFileSync(path.join(base, row.path));
      if (createHash('sha256').update(content).digest('hex') !== row.sha256) throw Error('SOURCE_CHANGED ' + row.path);
      const target = path.join(output, row.path);
      fs.mkdirSync(path.dirname(target), {recursive: true});
      fs.writeFileSync(target, content, {flag: 'wx'});
    }
    fs.writeFileSync(path.join(output, 'publication-manifest.json'), JSON.stringify(manifest, null, 2) + '\n', {flag: 'wx'});
  } catch (error) {
    // Only the new output created by this invocation is removed on failure.
    fs.rmSync(output, {recursive: true});
    throw error;
  }
  return output;
}

export function checkPublication(root, manifest) {
  if (manifest?.schemaVersion !== 1 || !Array.isArray(manifest.files) || !manifest.files.length) {
    return [{path: '', code: 'INVALID_MANIFEST'}];
  }
  const problems = [];
  if (containsString(manifest, secretContent)) problems.push({path: 'publication-manifest.json', code: 'SECRET_CONTENT'});
  if (containsString(manifest, privateHostPath)) problems.push({path: 'publication-manifest.json', code: 'PRIVATE_HOST_PATH'});
  const names = new Set();
  const selected = new Set(manifest.files.map(row => row?.path));
  const base = fs.realpathSync(root);
  const add = (name, code) => problems.push({path: name, code});
  for (const row of manifest.files) {
    const name = row?.path;
    if (typeof name !== 'string' || !name || name.includes('\\') || name.includes('\0') ||
        name.startsWith('/') || name.split('/').some(part => !part || part === '.' || part === '..') ||
        /^[a-z]:/i.test(name)) {
      add(typeof name === 'string' ? name : '', 'INVALID_PATH');
      continue;
    }
    if (names.has(name.toLowerCase())) add(name, 'DUPLICATE_PATH');
    if (name.toLowerCase() === 'publication-manifest.json') add(name, 'RESERVED_OUTPUT_PATH');
    names.add(name.toLowerCase());
    if (privateFolder.test(name) || privateFile.test(name)) {
      add(name, 'PRIVATE_PATH');
      continue;
    }
    if (row.review !== 'CLEARED') add(name, 'REVIEW_PENDING');
    if (!licenses.has(row.license)) add(name, 'LICENSE_PENDING');
    if (typeof row.evidence !== 'string' || !row.evidence.trim()) add(name, 'EVIDENCE_MISSING');
    let file = base;
    try {
      let symlink = false;
      for (const part of name.split('/')) {
        file = path.join(file, part);
        if (fs.lstatSync(file).isSymbolicLink()) { symlink = true; break; }
      }
      if (symlink) { add(name, 'SYMLINK'); continue; }
      if (!fs.statSync(file).isFile()) { add(name, 'NOT_A_FILE'); continue; }
      const content = fs.readFileSync(file);
      if (createHash('sha256').update(content).digest('hex') !== row.sha256) add(name, 'HASH_MISMATCH');
      const text = content.toString('utf8');
      if (secretContent.test(text)) add(name, 'SECRET_CONTENT');
      if (privateHostPath.test(text)) add(name, 'PRIVATE_HOST_PATH');
      if (name.endsWith('.json')) {
        try {
          const data = JSON.parse(text);
          if (!secretContent.test(text) && containsString(data, secretContent)) add(name, 'SECRET_CONTENT');
          if (!privateHostPath.test(text) && containsString(data, privateHostPath)) add(name, 'PRIVATE_HOST_PATH');
          if (['xiaowo-practice-r9', 'YunjiEncryptedBackup_v1'].includes(data?.schema) || data?.exportKind === 'FULL_BOOK' ||
              data?.schemaVersion === 'WOX_XiaowoBankRecord_v1') add(name, 'PRIVATE_RECORD_EXPORT');
        } catch {}
      }
      const dependencies = [];
      if (/\.(?:mjs|js)$/.test(name)) {
        const patterns = [/^\s*(?:import\s+(?:[^'";]*?\s+from\s*)?|export\s+[^'";]*?\s+from\s*)["'](\.[^"']+)["']/gm,
          /\bimport\(\s*["'](\.[^"']+)["']/g,
          /\bfetch\(\s*["'](\.?\.?\/?(?:bank|core|vendor)\/[^"']+)["']/g];
        for (const pattern of patterns) for (const match of text.matchAll(pattern)) dependencies.push(match[1]);
      }
      if (name.endsWith('.html')) {
        for (const match of text.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
          if (!/^(?:[a-z]+:|\/\/|#)/i.test(match[1])) dependencies.push(match[1]);
        }
      }
      for (const dependency of dependencies) {
        const target = path.posix.normalize(path.posix.join(path.posix.dirname(name), dependency.split(/[?#]/)[0]));
        if (!selected.has(target)) problems.push({path: name, code: 'MISSING_DEPENDENCY', dependency: target});
      }
    } catch (error) {
      add(name, ['ENOENT', 'ENOTDIR'].includes(error.code) ? 'MISSING_FILE' : 'READ_FAILED');
    }
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const root = fileURLToPath(new URL('../', import.meta.url));
    const { values } = parseArgs({ options: { manifest: { type: 'string', default: 'publication-manifest.json' }, out: { type: 'string' } }, allowPositionals: false });
    const name = values.manifest;
    if (!name.endsWith('.json') || path.isAbsolute(name) || name.includes('\\') ||
        name.split('/').some(part => !part || part === '.' || part === '..')) throw Error('INVALID_MANIFEST_PATH');
    let manifestPath = root;
    for (const part of name.split('/')) {
      manifestPath = path.join(manifestPath, part);
      if (fs.lstatSync(manifestPath).isSymbolicLink()) throw Error('SYMLINK_MANIFEST');
    }
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (values.out !== undefined) {
      const output = exportSource(root, manifest, values.out);
      console.log(JSON.stringify({status: 'EXPORTED', files: manifest.files.length, output}));
    } else {
      const problems = checkPublication(root, manifest);
      const counts = {};
      for (const row of problems) counts[row.code] = (counts[row.code] || 0) + 1;
      console.log(JSON.stringify({status: problems.length ? 'NOT_READY' : 'READY',
        files: manifest.files.length, problems: counts, examples: problems.slice(0, 12)}, null, 2));
      process.exitCode = problems.length ? 1 : 0;
    }
  } catch (error) {
    console.error('公开文件检查失败 ' + error.message);
    process.exitCode = 1;
  }
}
