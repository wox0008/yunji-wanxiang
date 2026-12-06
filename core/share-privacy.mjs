import {publicMethodSnapshot} from './method-provenance.mjs';
// Explicitly selected public fields only. Never inherit access parameters.
export function publicEntryLink(current,params={}){
  let source;try{source=new URL(current);}catch{return null;}
  if(!['http:','https:'].includes(source.protocol)||source.username||source.password||
      /^(localhost|127\.|\[::1\])/.test(source.hostname))return null;
  // Access scope of a hosted share code must be verified before redistributing it.
  if([...source.searchParams.keys()].some(k=>/sharecode|token|secret|key|auth|code/i.test(k)))return null;
  const url=new URL(source.pathname,source.origin);
  for(const key of ['study','review','reviewSeal']){
    if(params[key]!=null){const value=String(params[key]);if(value.length>100||/[\r\n]/.test(value))return null;url.searchParams.set(key,value);}
  }
  return url.href;
}
// Reference identity is part of the citation. Reject private links without fabricating a shortened URL.
export function publicSourceLink(current){
 if(typeof current!=='string'||!current.trim()||current.length>4096||/[\u0000-\u001f\u007f]/.test(current))return null;
 let u;try{u=new URL(current);}catch{return null;}
 if(!['http:','https:'].includes(u.protocol)||u.username||u.password||/^(?:localhost|127\.|\[::1\])/.test(u.hostname))return null;
 const secret=/^(?:access[_-]?token|id[_-]?token|refresh[_-]?token|token|secret|password|passwd|credential|authorization|auth|api[_-]?key|access[_-]?key|sharecode|session(?:id)?|signature|x-amz-.+|x-goog-.+)$/i;
 if([...u.searchParams.keys(),...new URLSearchParams(u.hash.slice(1).replace(/^\?/,'' )).keys()].some(k=>secret.test(k)))return null;
 return u.href;
}
export function sharedStudyCard(card,options={}){
  if(!card)return null;
  const disclosure=Object.fromEntries(['author','reflection','basis','boardNotes','timing','method','lineage','credit','explanation'].map(key=>[key,options[key]===true || ['basis','boardNotes','timing'].includes(key)&&options.annotations===true]));
  const responses=Object.fromEntries(Object.entries(card.responses||{}).map(([id,row])=>[id,{
    choice:row.choice,basis:disclosure.basis?String(row.basis||''):'',
    ...(disclosure.boardNotes&&row.boardNote?{boardNote:String(row.boardNote)}:{}),
    ...(disclosure.timing&&row.timing?{timing:String(row.timing)}:{}),
  }]));
  return {kind:card.kind,week:card.week,scope:card.scope,version:card.version,id:card.id,
    author:disclosure.author?card.author:'未署名',reflection:disclosure.reflection?card.reflection:'',
    attemptType:card.attemptType,exposure:card.exposure||{status:'UNRECORDED'},disclosure,
    methodSource:publicMethodSnapshot(card.methodSource,disclosure),
    publicExplanation:disclosure.explanation?card.publicExplanation:null,
    sealedAtUtc:card.sealedAtUtc,chartDate:card.chartDate,responses};
}
