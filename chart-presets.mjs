import {normalizeMethodSource,SOURCE_TYPES} from './core/method-provenance.mjs';
import {CONTENT_KINDS,CONTRIBUTOR_ROLES} from './core/source-attribution.mjs';
const LIMIT = 24;
const TIME_MODES = [['CIVIL','民用时'],['MEAN_SOLAR','平太阳时'],['TRUE_SOLAR','真太阳时']];
const DAYS = [['ZI','23:00 换日'],['MIDNIGHT','00:00 换日']];
const YEARS = [['normal','正月初一换年'],['exact','立春换年']];
const LAYERS = [['natal','本命'],['decadal','大限'],['yearly','流年']];

function validPreset(p) {
  return p && typeof p.id==='string' && /^CP-[0-9a-f-]{36}$/.test(p.id) &&
    typeof p.name==='string' && !!p.name.trim() && p.name.length<=32 &&
    TIME_MODES.some(([v])=>v===p.time?.timeMode) && Number.isFinite(p.time.longitudeDeg) && Math.abs(p.time.longitudeDeg)<=180 &&
    DAYS.some(([v])=>v===p.time?.dayBoundary) && YEARS.some(([v])=>v===p.school?.ziweiYearDivide) &&
    ['backYang','faceYang'].includes(p.school.liuyaoConvention) && [2,3].includes(p.school.baziQiYunDays) &&
    ['yang','yin','fei'].includes(p.school.qimenSchool) && ['auto','off'].includes(p.school.dstMode) &&
    LAYERS.some(([v])=>v===p.display?.ziweiLayer) && ['ziweiZoom','ziweiMainOnly','qimenEmphasis','westernTransits'].every(k=>typeof p.display[k]==='boolean');
}

export function createChartPresets({getState, getSettings, applySettings, save, topbar, tabbar, esc, toast, renderPage}) {
  const list=()=>Array.isArray(getState().chartPresets) ? getState().chartPresets.filter(validPreset) : [];
  const options=(id,label,choices,value)=>'<label class="f" for="'+id+'">'+label+'</label><select id="'+id+'">'+
    choices.map(([v,text])=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+text+'</option>').join('')+'</select>';
  const checkbox=(id,label,on)=>'<label class="preset-check"><input type="checkbox" id="'+id+'" '+(on?'checked':'')+'> '+label+'</label>';
  let editing = null;
  function render(returnTo) {
    const selected = list().find(p => p.id === editing);
    const {time,school,display}=selected || getSettings();
    const rows=list();
    const displayOnly=['board','bankflow','casebatchcard','workbook'].includes(returnTo?.name);
    return topbar('我的盘式',returnTo||{name:'home'})+'<main class="screen chart-presets">'+
      '<section class="card"><h2>'+(selected?'编辑盘式':'另存一套盘式')+'</h2><p class="small muted">'+(displayOnly?'本盘只套用显示偏好。排盘口径以原盘为准。':'选择常用口径和显示习惯，下次可一键套用。')+'</p>'+
      '<label class="f" for="chart-preset-name">盘式名称</label><input id="chart-preset-name" type="text" maxlength="32" value="'+esc(selected?.name||'')+'" placeholder="如：流年看盘">'+
      '<details class="audit"><summary>用法与来源（选填）</summary><div class="body"><p class="small muted">记录常用读法与出处。自留师承随私人备份保存，分享时另选。</p>'+
      [['name','所用方法',80],['tradition','流派口径',80],['sourceText','书名、篇章或出处',1200],['lineage','自留师承',800],['publicCredit','公开致谢',120]].map(([key,label,max])=>
        '<label class="f" for="preset-source-'+key+'">'+label+'</label><textarea id="preset-source-'+key+'" rows="2" maxlength="'+max+'">'+esc(selected?.methodSource?.[key]||'')+'</textarea>').join('')+
      options('preset-source-type','来源类型',[['','未选'],...SOURCE_TYPES],selected?.methodSource?.sourceType||'')+
      options('preset-content-kind','文字性质',[['','未记录'],...CONTENT_KINDS],selected?.methodSource?.contentKind||'')+
      '<details class="audit"><summary>贡献署名（选填）</summary><div class="body"><p class="small muted">按实际贡献填写，分享时随「方法致谢」单独选择。</p>'+CONTRIBUTOR_ROLES.map(([key,label])=>'<label class="f" for="preset-contributor-'+key+'">'+label+'</label><input type="text" id="preset-contributor-'+key+'" maxlength="120" value="'+esc(selected?.methodSource?.contributors?.[key]||'')+'">').join('')+'</div></details></div></details>'+
      '<details class="audit"><summary>排盘口径</summary><div class="body">'+
      options('preset-time','计时方式',TIME_MODES,time.timeMode)+
      '<label class="f" for="preset-longitude">太阳时经度</label><input id="preset-longitude" type="number" min="-180" max="180" step="any" value="'+esc(time.longitudeDeg)+'">'+
      options('preset-day','换日',DAYS,time.dayBoundary)+options('preset-year','紫微换年',YEARS,school.ziweiYearDivide)+
      options('preset-coins','六爻钱面',[['backYang','背为阳'],['faceYang','面为阳']],school.liuyaoConvention)+
      options('preset-qy','八字起运',[['3','三天一年'],['2','两天一年']],String(school.baziQiYunDays))+
      options('preset-qm-school','奇门派别',[['yang','阳盘'],['yin','阴盘'],['fei','飞盘']],school.qimenSchool)+
      options('preset-dst','夏令时',[['auto','自动'],['off','关闭']],school.dstMode)+
      '</div></details><details class="audit"><summary>显示偏好</summary><div class="body">'+options('preset-layer','紫微初始层',LAYERS,display.ziweiLayer||'natal')+
      checkbox('preset-zoom','紫微默认放大',display.ziweiZoom)+
      checkbox('preset-main','自由紫微盘先看主星',display.ziweiMainOnly)+
      checkbox('preset-qimen','奇门突出门干',display.qimenEmphasis)+
      checkbox('preset-transits','西占展开行运表',display.westernTransits!==false)+
      '</div></details><button type="button" class="act primary" data-preset-save data-ui-click="chartPresetAction(\'save\')">保存盘式</button>'+
      (selected?'<button type="button" class="act ghost" data-ui-click="chartPresetAction(\'cancel\')">取消编辑</button>':'')+'</section>'+
      (rows.length?'<section data-preset-list><h2 class="notebook-group-title">已存盘式</h2>'+rows.map(p=>{
        const apply='chartPresetAction("apply",'+JSON.stringify(p.id)+')';
        const text=TIME_MODES.find(([v])=>v===p.time.timeMode)[1]+' · '+YEARS.find(([v])=>v===p.school.ziweiYearDivide)[1];
        return '<div class="card preset-row"><div><b>'+esc(p.name)+'</b><small>'+esc(text)+'</small></div>'+
          '<div class="preset-actions"><button type="button" class="chip" data-preset-apply data-ui-click="'+esc(apply)+'">'+
          (displayOnly?'套用显示并返回':returnTo?.name==='cast'?'套用并返回':'套用')+'</button>'+
          '<button type="button" class="chip" data-preset-edit data-ui-click="'+esc('chartPresetAction("edit",'+JSON.stringify(p.id)+')')+'">编辑</button>'+
          '<button type="button" class="chip" data-preset-remove data-ui-click="'+esc('chartPresetAction("remove",'+JSON.stringify(p.id)+')')+'">删除</button></div></div>';
      }).join('')+'</section>':'<p class="card muted">已保存的盘式会列在这里。</p>')+'</main>'+tabbar('home');
  }
  function action(kind,id) {
    const selected = list().find(p=>p.id===id);
    if (kind==='apply') {
      if (selected && applySettings(selected)) {renderPage('applied');toast('已套用「'+selected.name+'」');}
      return;
    }
    if (kind==='edit' || kind==='cancel') {
      editing = kind==='edit' ? selected?.id || null : null;
      renderPage();
      document.getElementById('chart-preset-name')?.focus();
      return;
    }
    if (kind==='remove') {
      if (!selected || !confirm('删除盘式「'+selected.name+'」？')) return;
      if (write(list().filter(p=>p.id!==selected.id))) {
        if (editing===selected.id) editing=null;
        renderPage();
        toast('盘式已删除');
      }
      return;
    }
    if (kind!=='save') return;
    const name=document.getElementById('chart-preset-name')?.value.trim();
    const rows=list();
    if (!name) {toast('先给盘式起个名字');return;}
    if (rows.some(p=>p.name===name && p.id!==editing)) {toast('这个名字已在使用，请另取名称');return;}
    const current = rows.find(p=>p.id===editing);
    if (!current && rows.length>=LIMIT) {toast('已保存 '+LIMIT+' 套盘式');return;}
    const value=id=>document.getElementById(id)?.value;
    const checked=id=>!!document.getElementById(id)?.checked;
    const preset={id:current?.id || 'CP-'+crypto.randomUUID(),name,revision:(current?.revision||0)+1,
      methodSource:normalizeMethodSource(Object.fromEntries(['name','tradition','sourceText','lineage','publicCredit'].map(k=>[k,value('preset-source-'+k)]).concat([['sourceType',value('preset-source-type')],['contentKind',value('preset-content-kind')],['contributors',Object.fromEntries(CONTRIBUTOR_ROLES.map(([k])=>[k,value('preset-contributor-'+k)]))]]))),
      time:{timeMode:value('preset-time'),longitudeDeg:value('preset-longitude')===''?NaN:Number(value('preset-longitude')),dayBoundary:value('preset-day')},
      school:{liuyaoConvention:value('preset-coins'),baziQiYunDays:Number(value('preset-qy')),ziweiYearDivide:value('preset-year'),
        qimenSchool:value('preset-qm-school'),dstMode:value('preset-dst')},
      display:{ziweiLayer:value('preset-layer'),ziweiZoom:checked('preset-zoom'),ziweiMainOnly:checked('preset-main'),
        qimenEmphasis:checked('preset-qimen'),westernTransits:checked('preset-transits')},
    };
    if (!validPreset(preset)) {toast('请核对排盘口径与经度');return;}
    const next=current ? rows.map(p=>p.id===current.id ? preset : p) : [...rows,preset];
    if (write(next)) {
      editing=null;
      renderPage();
      toast('已保存「'+name+'」');
    }
  }
  function write(rows) {
    const state=getState(), prior=state.chartPresets;
    state.chartPresets=rows;
    if (save()===true) return true;
    state.chartPresets=prior;
    toast('盘式未能保存，请检查本机存储');
    return false;
  }
  function merge(incoming) {
    if (!Array.isArray(incoming)) return 0;
    const state=getState(), rows=list(), before=rows.length;
    for (const p of incoming) {
      if (rows.length>=LIMIT) break;
      if (validPreset(p) && !rows.some(old=>old.id===p.id || old.name===p.name)) rows.push(p);
    }
    if (rows.length>before) state.chartPresets=rows;
    return rows.length-before;
  }
  return {render,action,merge};
}
