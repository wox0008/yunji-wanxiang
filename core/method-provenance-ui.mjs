import {readMethodSnapshot,normalizeMethodSource,SOURCE_TYPES} from './method-provenance.mjs';
import {CONTENT_KINDS,contributorRows} from './source-attribution.mjs';
const LABELS={school:'本门',method:'起盘方式',chartKind:'盘类',chartDate:'查盘日期',calendar:'历法',engine:'排盘计算',source:'盘面出处',
 timeMode:'计时',longitudeDeg:'经度',dayBoundary:'换日',timeZone:'时区',utcOffsetMinutes:'UTC 偏移分钟',liuyaoConvention:'钱面',ziweiYearDivide:'紫微换年',baziQiYunDays:'起运天数',qimenSchool:'奇门派别',dstMode:'夏令时'};
const VALUES={time:'时间起盘',manual:'手工录入',number:'数字起卦',name:'卦名选择',natal:'本命',instant:'即时',yao:'摇卦',meihua:'梅花',liuyao:'六爻',qimen:'奇门',ziwei:'紫微',bazi:'八字',CIVIL:'民用时',MEAN_SOLAR:'平太阳时',TRUE_SOLAR:'真太阳时',ZI:'23:00 换日',MIDNIGHT:'00:00 换日',backYang:'背为阳',faceYang:'面为阳',normal:'正月初一',exact:'立春',yang:'阳盘',yin:'阴盘',fei:'飞盘',auto:'自动',off:'关闭'};
const actualSummary=actual=>Object.entries(actual).flatMap(([k,v])=>v&&typeof v==='object'?Object.entries(v).filter(([,b])=>b!==''&&b!=null).map(([a,b])=>(LABELS[a]||a)+'：'+(VALUES[b]||b)):v!==''&&v!=null?[(LABELS[k]||k)+'：'+(VALUES[v]||v)]:[]).join(' · ');
export function methodSummary(snapshot){
 const s=readMethodSnapshot(snapshot);if(!s)return '';
 return [s.details.name,s.details.tradition,actualSummary(s.actual)].filter(Boolean).join(' · ');
}
export function methodSourceHTML(snapshot,esc,{privateDetails=true,expanded=false,emptyLabel='本次未填写方法来源。'}={}){
 const s=readMethodSnapshot(snapshot);if(!s)return '<p class="small muted">'+esc(emptyLabel)+'</p>';
 const row=(label,v)=>v?'<p class="open-preserve"><b>'+label+'</b> · '+esc(v)+'</p>':'';
 const d=s.details;
 return '<details class="audit method-source" '+(expanded?'open':'')+'><summary>用法与来源</summary><div class="body">'+
 row('所用方法',d.name)+row('流派口径',d.tradition)+row(SOURCE_TYPES.find(([v])=>v===d.sourceType)?.[1]||'出处',d.sourceText)+
 row('文字性质',CONTENT_KINDS.find(([v])=>v===d.contentKind)?.[1])+contributorRows(d.contributors).map(([label,name])=>row(label,name)).join('')+row('公开致谢',d.publicCredit)+(privateDetails?row('自留师承',d.lineage):'')+row('当次口径',actualSummary(s.actual))+
 '<p class="small muted">自填来源，不改变本题排盘与计分规则。</p></div></details>';
}
export function methodPickerHTML(presets,snapshot,{id,action,esc}){
 const current=readMethodSnapshot(snapshot),rows=(Array.isArray(presets)?presets:[]).filter(p=>normalizeMethodSource(p.methodSource));
 return '<details class="audit"><summary>用法与来源（选填）</summary><div class="body"><label class="f" for="'+esc(id)+'">本次采用</label><select id="'+esc(id)+'" data-ui-change="'+esc(action)+'">'+
 '<option value="" '+(!current?'selected':'')+'>不填写</option>'+(current?'<option value="__CURRENT" selected>当次记录 · '+esc(current.details.name||current.presetName||'已保存来源')+'</option>':'')+
 rows.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name+' · '+(p.methodSource.name||'已填来源'))+'</option>').join('')+'</select>'+
 (current?methodSourceHTML(current,esc):'<p class="small muted">可在「我的盘式」填写出处，再选入本案。来源只作记录。</p>')+'</div></details>';
}
