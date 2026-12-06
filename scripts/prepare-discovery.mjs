import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const pages=['index','en','cases','cases-en','guide','guide-en','example','example-en'];
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
export function prepareDiscovery(root,value){
 let base;
 try{base=new URL(value);}catch{throw Error('PUBLIC_BASE_REQUIRED');}
 if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||
    !base.pathname.endsWith('/')||/^(localhost|127\.|\[::1\])/.test(base.hostname))throw Error('PUBLIC_BASE_REQUIRED');
 const share=path.join(root,'intro/assets/share.png');
 if(!fs.statSync(share).isFile())throw Error('SHARE_IMAGE_REQUIRED');
 const updates=pages.map(name=>{
  const file=path.join(root,'intro',name+'.html');
  const original=fs.readFileSync(file,'utf8');
  const canonical=new URL('intro/'+name+'.html',base).href;
  const image=new URL('intro/assets/share.png',base).href;
  const block=`<!-- PUBLIC_DISCOVERY_URLS -->\n<link rel="canonical" href="${escape(canonical)}">\n<meta property="og:url" content="${escape(canonical)}">\n<meta property="og:image" content="${escape(image)}">\n<meta name="twitter:image" content="${escape(image)}">\n<!-- END_PUBLIC_DISCOVERY_URLS -->`;
  const marker=/<!-- PUBLIC_DISCOVERY_URLS -->(?:[\s\S]*?<!-- END_PUBLIC_DISCOVERY_URLS -->)?/;
  if(!marker.test(original))throw Error('DISCOVERY_MARKER_MISSING '+name);
  const content=original.replace(marker,block).replace('name="robots" content="noindex,follow"','name="robots" content="index,follow"');
  return {file,content,canonical};
 });
 // Validate every input before writing. The sitemap lists eight public pages; it does not restrict indexing.
 for(const {file,content} of updates)fs.writeFileSync(file,content);
 fs.writeFileSync(path.join(root,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+updates.map(p=>'<url><loc>'+escape(p.canonical)+'</loc></url>').join('\n')+'\n</urlset>\n');
 return updates.map(p=>p.canonical);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 if(process.argv.length!==3){console.error('Usage: npm run prepare:discovery -- https://approved-public-host/app/');process.exitCode=1;}
 else{try{const root=fileURLToPath(new URL('../',import.meta.url));console.log(prepareDiscovery(root,process.argv[2]).join('\n'));}catch(e){console.error(e.message);process.exitCode=1;}}
}
