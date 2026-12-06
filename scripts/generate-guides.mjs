import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';

const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const inline=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
export function guideContent(markdown,en=false){
 const sections=markdown.trim().split(/\n\s*\n/).filter(s=>!s.startsWith('# '));
 const body=sections.map(s=>s.startsWith('## ')?'<h2'+(/适用对象|Who it is for/.test(s)?' id="audience"':'')+'>'+inline(s.slice(3))+'</h2>':
   s.startsWith('- ')?'<ul>'+s.split('\n').map(l=>'<li>'+inline(l.replace(/^- /,''))+'</li>').join('')+'</ul>':'<p>'+inline(s.replaceAll('\n',' '))+'</p>').join('\n');
 const heading=en?'From one question<br>to a complete case.':'从一题开始，<br>回到同一案。';
 const contribution=en?'<h2>Contribute a case, a source correction or a fix.</h2><p>Send a case identifier, your original reading, the information cutoff and source edition. Say whether you already knew the outcome and what you permit to be shared. For a software issue, include steps, expected behavior and actual behavior. Keep private case details out of public reports.</p><a href="mailto:WOX00018@gmail.com">Contact WOX →</a>':
   '<h2>从一案、一条出处开始共建。</h2><p>可以贡献原法占例、出处校勘、共修心得或可复现的问题。请附题号、资料切点、原断与出处，说明是否已知结果及允许公开的范围。程序问题写清操作步骤、预期与实际表现。私密案卷不要附在公开反馈中。</p><a href="mailto:WOX00018@gmail.com">交流与联系 →</a>';
 return '<div class="article-head"><p class="eyebrow">'+(en?'QUICK GUIDE':'使用说明')+'</p><h1>'+heading+'</h1></div>\n<article class="case-article guide-copy">'+body+'</article>\n<section class="closing" id="contribute">'+contribution+'</section>\n<div class="actions"><a class="primary" href="../index.html?entry=practice">'+(en?'Try a case (Chinese) →':'开始练一案 →')+'</a></div>';
}
export function generateGuides(root){
 for(const [doc,page,en] of [['USAGE.md','guide.html',false],['USAGE.en.md','guide-en.html',true]]){
  const file=path.join(root,'intro',page),html=fs.readFileSync(file,'utf8');
  const marker=/<!-- GUIDE_CONTENT -->[\s\S]*?<!-- END_GUIDE_CONTENT -->/;
  if(!marker.test(html))throw Error('GUIDE_MARKER_MISSING');
  fs.writeFileSync(file,html.replace(marker,'<!-- GUIDE_CONTENT -->\n'+guideContent(fs.readFileSync(path.join(root,'docs',doc),'utf8'),en)+'\n<!-- END_GUIDE_CONTENT -->'));
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)generateGuides(fileURLToPath(new URL('../',import.meta.url)));
