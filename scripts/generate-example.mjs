import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const inline=s=>escape(s).replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,'<a href="$2" rel="noreferrer">$1</a>');
export function exampleContent(markdown){
 const blocks=markdown.trim().split(/\n\s*\n/);
 return blocks.map((s,i)=>i===0?'<div class="article-head"><h1>'+inline(s.replace(/^# /,''))+'</h1></div>':
  s.startsWith('## ')?'<h2>'+inline(s.slice(3))+'</h2>':s.startsWith('- ')?'<ul>'+s.split('\n').map(l=>'<li>'+inline(l.slice(2))+'</li>').join('')+'</ul>':'<p>'+inline(s.replaceAll('\n',' '))+'</p>').join('\n');
}
export function generateExamples(root){
 for(const [doc,page,template,en] of [['WORKED_EXAMPLE.md','example.html','cases.html',false],['WORKED_EXAMPLE.en.md','example-en.html','cases-en.html',true]]){
  const source=fs.readFileSync(path.join(root,'intro',template),'utf8');
  const title=en?'Worked example | Yunji Wanxiang':'完整示范｜云笈万象';
  const description=en?'Follow an original question from information cutoff and reading to outcome evidence, including abstention and an unresolved investor-return question.':'从题意、原断到应验依据，看 Google IPO 与投资人回款怎样分别验断，保留弃权和未决。';
  let html=source.replace(/<title>[^<]*<\/title>/,'<title>'+title+'</title>')
   .replace(/(<meta name="description" content=")[^"]*(">)/,'$1'+description+'$2')
   .replace(/(<meta property="og:title" content=")[^"]*(">)/,'$1'+title+'$2')
   .replace(/(<meta property="og:description" content=")[^"]*(">)/,'$1'+description+'$2');
  html=html.replace(/(<link rel="alternate"[^>]+href=")[^"]+/, '$1'+(en?'example.html':'example-en.html'));
  html=html.replace(new RegExp('href="'+(en?'cases.html':'cases-en.html')+'"'), 'href="'+(en?'example.html':'example-en.html')+'"');
  const target=path.join(root,'intro',page);
  const previous=fs.existsSync(target)?fs.readFileSync(target,'utf8'):'';
  const discovery=/<!-- PUBLIC_DISCOVERY_URLS -->(?:[\s\S]*?<!-- END_PUBLIC_DISCOVERY_URLS -->)?/;
  html=html.replace(discovery,previous.match(discovery)?.[0]||'<!-- PUBLIC_DISCOVERY_URLS -->');
  const robots=previous.includes('name="robots" content="index,follow"')?'index,follow':'noindex,follow';
  html=html.replace(/name="robots" content="[^"]*"/,'name="robots" content="'+robots+'"');
  html=html.replace("script-src 'none'","script-src 'self'").replace('<body>','<body data-demo="google-ipo">');
  html=html.replace('</body>','<script type="module" src="assets/demo-exposure.mjs"></script></body>');
  const content=exampleContent(fs.readFileSync(path.join(root,'docs',doc),'utf8'));
  const actions='<div class="actions"><a class="primary" href="../index.html?entry=technology">'+(en?'Open the ten-company topic (Chinese) →':'打开首发科技十案 →')+'</a><a href="'+(en?'cases-en.html':'cases.html')+'">'+(en?'Choose another topic':'选择其他案例')+'</a></div>';
  html=html.replace(/<main id="main">[\s\S]*?<\/main>/,'<main id="main" class="worked-example"><!-- EXAMPLE_CONTENT -->\n'+content+'\n<!-- END_EXAMPLE_CONTENT -->'+actions+'</main>');
  html=html.replace(/href="(\.\.\/index\.html[^"]*)"/g,(_,href)=>'href="'+href+(href.includes('?')?'&amp;':'?')+'demo=google-ipo"');
  fs.writeFileSync(path.join(root,'intro',page),html);
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)generateExamples(fileURLToPath(new URL('../',import.meta.url)));
