export function calendarDate(value) {
  const parts = String(value || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!parts) return '';
  const iso = parts[1]+'-'+parts[2].padStart(2,'0')+'-'+parts[3].padStart(2,'0');
  const date = new Date(iso+'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0,10)===iso ? iso : '';
}

export function stepChartDate(value, unit, delta) {
  const iso = calendarDate(value);
  if (!iso || !Number.isInteger(delta)) return '';
  const date = new Date(iso+'T00:00:00Z');
  const day = date.getUTCDate();
  if (unit === 'day') date.setUTCDate(day+delta);
  else if (unit === 'month') {
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth()+delta);
    const last = new Date(date);
    last.setUTCMonth(last.getUTCMonth()+1,0);
    date.setUTCDate(Math.min(day,last.getUTCDate()));
  } else return '';
  return calendarDate(date.toISOString().slice(0,10));
}

export function chartDateSteps(esc, date, action, min='', max='') {
  const moves = [['month',-1,'前一月','month-prev'],['day',-1,'前一日','day-prev'],
    ['day',1,'后一日','day-next'],['month',1,'后一月','month-next']];
  return '<div class="chart-date-steps" aria-label="前后查盘日期">'+moves.map(([unit,delta,label,key])=>{
    const target = stepChartDate(date,unit,delta);
    const allowed = target && (!min || target>=min) && (!max || target<=max);
    return '<button type="button" class="chip" data-chart-step="'+key+'" '+(allowed?'data-ui-click="'+esc(action(target))+'"':'disabled')+'>'+label+'</button>';
  }).join('')+'</div>';
}
