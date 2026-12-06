import {getHexagramText,ziweiFlights,qimenReferences} from './chart-references.mjs';
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const source=r=>`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.title)} · 固定版本</a>`;
export function hexReferenceHTML(chart) {
 if(!chart?.ben)return '';
 const moving=Array.isArray(chart.moving)?chart.moving:[chart.moving];
 try{
  const panel=(hex,tag,marks)=>{const r=getHexagramText(hex);return `<section class="reference-text"><h3>${esc(tag)} · ${esc(hex.name)}</h3><p>${esc(r.statement)}</p>${r.lines.map(l=>`<div class="reference-line ${marks.includes(l.position)?'is-moving':''}">${esc(l.text)}${marks.includes(l.position)?' <span class="chip">动</span>':''}</div>`).join('')}${r.special.length?`<p>${r.special.map(esc).join('<br>')}</p>`:''}<p class="reference-source">${source(r.source)}</p></section>`;};
  return `<details class="card hex-reference"><summary>卦辞与爻辞</summary>${panel(chart.ben,'本卦',moving)}${chart.bian&&chart.bian.name!==chart.ben.name?`<details class="audit"><summary>变卦原文 · ${esc(chart.bian.name)}</summary><div class="body">${panel(chart.bian,'变卦',[])}</div></details>`:''}<details class="audit"><summary>文本来源与读法</summary><p class="reference-source">《周易》维基文库转录，逐卦固定版本；异文随原页保留，未完成底本影印校勘。古籍原文属公有领域，转录归属维基文库（CC BY-SA 4.0）。此处供查辞，纳甲、体用仍依所选原法，不把辞意自动换算为成败。</p></details></details>`;
 }catch(e){return `<details class="card"><summary>卦辞与爻辞</summary><p>${esc(e.message)}</p></details>`;}
}
export function flightHTML(chart,index,onTarget) {
 try{
 const flights=ziweiFlights(chart,index),p=chart.palaces[index];
 return `<section class="flight-reference"><h3>宫干飞化 · ${esc(p.heavenlyStem||p.stem)}干</h3>${flights.map(f=>f.to==null?`<div class="flight-row"><b class="flight-tag">${f.mutagen}</b><span>${esc(f.star)}</span><span class="small muted flight-destination">${f.status==='MISSING'?'缺星位':'星位重复'}</span></div>`:`<button class="flight-row" data-ui-click="${esc(onTarget(f.to))}"><b class="flight-tag">${f.mutagen}</b><span>${esc(f.star)}</span><span class="flight-destination">${f.selfLoop?'自化':`入${esc(f.targetName)}`} ${esc(f.targetBranch)}</span></button>`).join('')}<details class="audit"><summary>飞化口径</summary><p class="reference-source">依本盘宫干与 iztro 2.6.1 默认十干四化表定位星曜，点目标宫可继续查看。这里是宫干飞化，生年、大限与流年四化分别保留；不据此自动生成事件断语。<a href="https://docs.iztro.com/posts/palace" target="_blank" rel="noopener noreferrer">宫位接口出处</a></p></details></section>`;
 }catch(e){return `<p class="small muted">宫干飞化：${esc(e.message)}</p>`;}
}
export function qimenReferenceHTML(chart,palace) {
 try{
 const r=qimenReferences(chart,palace);if(r.center)return '<p class="small muted">中宫寄干随所寄宫查干应。</p>';
 return `<details class="qimen-reference"><summary>干应与格局原文</summary><h3>天地盘干应</h3>${r.keying.map(x=>`<div class="reference-line"><b>${esc(x.inputStems.upper)}加${esc(x.inputStems.lower)}</b><span class="small muted"> · 天盘${x.upperRole}／地盘${x.lowerRole}</span><p class="reference-text">${esc(x.rawText)}</p>${x.canonicalPairBound?'':'<p class="small muted">原文下干作「卒」，配对待校，此条不作已定干应。</p>'}${x.uncertainties.includes('SOURCE_MARKS_TWO_CLAUSES_ERRONEOUS')?'<p class="small muted">原页标注末二句有误，保留原标记。</p>':''}${Object.values(x.inputStems).includes('戊')?'<p class="small muted">本谱依篇末说明，以甲记戊。</p>':''}</div>`).join('')}<p class="reference-source">${source(r.keying[0].source)} · 混合百神</p>${r.profiles.map(p=>`<details class="audit"><summary>${p.title} · 本宫与全局格局</summary><div class="body">${p.rules.length?p.rules.map(x=>`<p><b>${esc(x.name)}</b>${x.palace?'':' · 全局'}<br><span class="reference-text">${esc(x.rawText)}</span><br>${source(x.source)}</p>`).join(''):'本次已接规则中无匹配条目。'}</div></details>`).join('')}<p class="reference-source">已接基础格局与干应，保留两书的击刑、丁奇入墓差异；不合并为完整格局库。原文条件与疑字不省略，影印校勘尚未完成。</p></details>`;
 }catch(e){return `<details><summary>干应与格局原文</summary><p class="small muted">${esc(e.message)}</p></details>`;}
}
