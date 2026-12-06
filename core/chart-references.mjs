// Reference-only projection. Existing chart and sealed readings are never changed.
import { ZHOUYI_TEXTS } from './zhouyi-texts.mjs';
import { lookupQimenClassicalKeYing } from './qimen-classical-keying.mjs';
import { detectQimenStructuralRules } from './qimen-structural-rules.mjs';
export const MUTAGEN_STARS=Object.freeze({甲:['廉贞','破军','武曲','太阳'],乙:['天机','天梁','紫微','太阴'],丙:['天同','天机','文昌','廉贞'],丁:['太阴','天同','天机','巨门'],戊:['贪狼','太阴','右弼','天机'],己:['武曲','贪狼','天梁','文曲'],庚:['太阳','武曲','太阴','天同'],辛:['巨门','太阳','文曲','文昌'],壬:['天梁','紫微','左辅','武曲'],癸:['破军','巨门','太阴','贪狼']});
export function getHexagramText(hex) {
 const found=ZHOUYI_TEXTS.entries.find(x=>x.upper===hex?.upper&&x.lower===hex?.lower);
 if(!found)throw Error('卦象不完整，无法对应原文');return structuredClone(found);
}
export function ziweiFlights(chart,index) {
 const palaces=chart?.palaces,p=palaces?.[index];
 if(!p||palaces.length!==12)throw Error('缺少完整十二宫');
 const stem=p.heavenlyStem||p.stem,stars=MUTAGEN_STARS[stem];
 if(!stars)throw Error('本宫宫干未提供');
 return stars.map((star,k)=>{
  const targets=palaces.flatMap((t,i)=>['majorStars','minorStars','adjectiveStars'].some(key=>(t[key]||[]).some(s=>(typeof s==='string'?s:s.name)===star))?[i]:[]);
  const to=targets.length===1?targets[0]:null;
  return {from:index,to,star,mutagen:['禄','权','科','忌'][k],selfLoop:to===index,status:targets.length===1?'BOUND':targets.length?'AMBIGUOUS':'MISSING',sourceStem:stem,source:'iztro 2.6.1 · default · 宫干四化',targetName:to==null?null:palaces[to].name,targetBranch:to==null?null:palaces[to].earthlyBranch||palaces[to].branch};
 });
}
const nums=['1','2','3','4','6','7','8','9'];
const stems=text=>{
 const a=String(text||'').trim().split(/[\s/／]+/).filter(Boolean);
 if(!a.length||a.length>2||a.some(s=>!/^([乙丙丁戊己庚辛壬癸])$/.test(s))||new Set(a).size!==a.length)throw Error('盘干缺失或格式不完整');
 return a.map((stem,i)=>({stem,role:a.length===2&&i===0?'寄干':'本宫干'}));
};
export function qimenReferences(chart,palace) {
 const raw=chart?.raw;if(!raw)throw Error('缺少原始奇门盘');
 if(!nums.includes(String(palace)))return {keying:[],profiles:[],center:true};
 const tian=stems(raw.tianPan[palace]),di=stems(raw.diPan[palace]);
 const keying=tian.flatMap(t=>di.map(d=>({...lookupQimenClassicalKeYing(t.stem,d.stem),upperRole:t.role,lowerRole:d.role})));
 const palaces=nums.map(number=>({number,heavenStems:stems(raw.tianPan[number]),star:raw.jiuXing[number],gate:raw.baMen[number]}));
 const profiles=['BAOJIAN_PATTERN_TEXT','DUNJIA_YANYI_WANGZHANG'].map(profile=>({profile,title:profile==='BAOJIAN_PATTERN_TEXT'?'《奇门宝鉴御定》':'《遁甲演义》',rules:detectQimenStructuralRules({palaces,dayGan:raw.siZhu?.day?.[0]||chart.info?.siZhu?.day?.[0],timeGan:raw.siZhu?.time?.[0]||chart.info?.siZhu?.time?.[0],currentInstrument:raw.xunShou,profile}).filter(r=>!r.palace||r.palace===String(palace))}));
 return {keying,profiles};
}
