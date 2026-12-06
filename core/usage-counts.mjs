// Optional first-party aggregates. No cookies, IDs, URL, referrer or form data.
const EVENTS=new Set(['app_open','page_view','practice_open','seal_original','reveal_result']);
const SECTIONS=new Set(['home','practice','archive','score','library','about']);
export function sectionForRoute(route){
  const name=typeof route==='string'?route:route?.name;
  if(['bank','bankflow','casebatch','casebatchcard','cast','board','ask','workbook','opencase'].includes(name))return 'practice';
  if(['cases','detail','sealed','reveal','bankdetail','casebatchreveal','openrecord','settle'].includes(name))return 'archive';
  if(name==='score')return 'score';
  if(['library','drills','weekly','openbank','contest','contestreader','sources'].includes(name))return 'library';
  if(['about','privacy','terms','licenses','guide'].includes(name))return 'about';
  return 'home';
}
export function createUsageCounter({release,send,allowed=()=>true,visible=()=>true,now=Date.now}){
  if(!/^R\d+\.\d+\.\d+-wb\d+$/.test(release)||release.length>40)throw Error('Invalid count release');
  let windowStart=now(),count=0,inflight=0,pausedUntil=0;
  return {async track(event,section){
    try{
      if(!EVENTS.has(event)||!SECTIONS.has(section)||!allowed()||!visible()||typeof send!=='function')return false;
      const time=now();if(time<pausedUntil)return false;
      if(time-windowStart>=60000){windowStart=time;count=0;}
      if(count>=60||inflight>=4)return false;
      count++;inflight++;
      try{
        const result=await send({p_release:release,p_event:event,p_section:section});
        if(result===false){pausedUntil=now()+60000;return false;}return true;
      }catch{pausedUntil=now()+60000;return false;}
      finally{inflight--;}
    }catch{return false;}
  }};
}
let sink=null,policy=()=>false;
export function configureUsagePolicy(fn){policy=fn;}
export function installUsageSink(counter){sink=counter;}
export function usageCountsAvailable(){return !!sink;}
export function countUsage(event,section='practice'){
  try{if(policy())void sink?.track(event,section);}catch{/* Never interrupt practice. */}
}
