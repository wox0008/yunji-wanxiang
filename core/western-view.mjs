export const BODIES = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'];
export const ASPECTS = [['conjunction',0],['sextile',60],['square',90],['trine',120],['opposition',180]];
const DAY = 86400000;
const HOUR = DAY / 24;
const signed = degrees => ((degrees+180)%360+360)%360-180;

export function westernLongitude(engine, body, at) {
  if (!BODIES.includes(body) || !Number.isFinite(+at)) throw Error('行运计算资料无效');
  const result = engine.Ecliptic(engine.GeoVector(body,at,true)).elon;
  if (!Number.isFinite(result)) throw Error('行运黄经不可用');
  return result;
}

export function aspectBetween(a,b,limit) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const distance=Math.abs(signed(a-b));
  const match=ASPECTS.find(([,angle])=>Math.abs(distance-angle)<=limit);
  return match ? {aspect:match[0],angle:match[1],orb:Math.abs(distance-match[1])} : null;
}

export function natalAspects(points,orb=5) {
  return points.flatMap((a,i)=>points.slice(i+1).flatMap(b=>{
    if (!BODIES.includes(a.body) || !BODIES.includes(b.body)) return [];
    const aspect=aspectBetween(a.lonDeg,b.lonDeg,orb);
    return aspect ? [{...aspect,transit:a.body,natal:b.body}] : [];
  })).sort((a,b)=>a.orb-b.orb);
}

export function computeTransits(engine,points,at,limit=3) {
  const longitude=(body,ms)=>westernLongitude(engine,body,new Date(ms));
  const positions=BODIES.map(body=>({body,lonDeg:longitude(body,+at)}));
  const rows=positions.flatMap(a=>{
    const before=longitude(a.body,+at-HOUR);
    const after=longitude(a.body,+at+HOUR);
    return points.flatMap(b=>{
      const aspect=aspectBetween(a.lonDeg,b.lonDeg,limit);
      if (!aspect) return [];
      const target=b.lonDeg+Math.sign(signed(a.lonDeg-b.lonDeg))*aspect.angle;
      const rate=signed(after-before)/2;
      const d=signed(a.lonDeg-target);
      const phase=aspect.orb<0.001?'近精确':Math.abs(rate)<0.00005?'近停滞':d*rate<0?'入相':'出相';
      return [{...aspect,transit:a.body,natal:b.body,target,phase,limit}];
    });
  }).sort((a,b)=>a.orb-b.orb);
  return {positions,rows};
}

export function transitWindow(engine,row,at,span=60) {
  const center=+at;
  const evaluate=ms=>signed(westernLongitude(engine,row.transit,new Date(ms))-row.target);
  const centerError=evaluate(center);
  if (Math.abs(centerError)>row.limit) return null;
  const step=6*HOUR;
  const bounds=[center-span*DAY,center+span*DAY];
  const knots=[];
  for (let time=bounds[0];time<bounds[1];time+=step) knots.push({time,error:evaluate(time)});
  knots.push({time:bounds[1],error:evaluate(bounds[1])});
  if (!knots.some(knot=>knot.time===center)) knots.push({time:center,error:centerError});
  knots.sort((a,b)=>a.time-b.time);
  // A near-station approach can enter and leave between two six-hour samples.
  // Refine each sampled turning point before bracketing phase and orb boundaries.
  const turns=[];
  for (let i=1;i<knots.length-1;i++) {
    const a=knots[i-1], b=knots[i];
    let end=i+1;
    while (end+1<knots.length && knots[end].error===b.error) end++;
    const c=knots[end];
    const left=b.error-a.error, right=c.error-b.error;
    if (left*right>=0 || Math.max(Math.abs(a.error),Math.abs(b.error),Math.abs(c.error))>row.limit+20) continue;
    const direction=left<0?1:-1;
    let lo=a.time,hi=c.time;
    while (hi-lo>1000) {
      const x=(2*lo+hi)/3,y=(lo+2*hi)/3;
      if (direction*evaluate(x)<direction*evaluate(y)) hi=y;
      else lo=x;
    }
    const time=(lo+hi)/2;
    turns.push({time,error:evaluate(time)});
  }
  const samples=[...knots,...turns].sort((a,b)=>a.time-b.time);
  const index=samples.findIndex(point=>point.time===center);
  let left=index,right=index;
  while (left>0 && Math.abs(samples[left-1].error)<=row.limit) left--;
  while (right+1<samples.length && Math.abs(samples[right+1].error)<=row.limit) right++;
  function root(lo,hi,fn) {
    const sign=Math.sign(fn(lo));
    if (sign===0) return lo;
    if (fn(hi)===0) return hi;
    while (hi-lo>1000) {
      const mid=(lo+hi)/2;
      if (Math.sign(fn(mid))===sign) lo=mid;
      else hi=mid;
    }
    return (lo+hi)/2;
  }
  const edge=ms=>Math.abs(evaluate(ms))-row.limit;
  const start=left>0?{time:root(samples[left-1].time,samples[left].time,edge),clipped:false}:{time:bounds[0],clipped:true};
  const end=right+1<samples.length?{time:root(samples[right].time,samples[right+1].time,edge),clipped:false}:{time:bounds[1],clipped:true};
  const segments=[{time:start.time,error:evaluate(start.time)},...samples.slice(left,right+1),{time:end.time,error:evaluate(end.time)}];
  const hits=[];
  for (let i=0;i<segments.length;i++) {
    const point=segments[i], next=segments[i+1];
    if (Math.abs(point.error)<0.000001) hits.push(point.time);
    if (next && point.error*next.error<0) hits.push(root(point.time,next.time,evaluate));
  }
  const exact=hits.filter((time,i)=>!i || time-hits[i-1]>2000);
  return {start,end,exact};
}
