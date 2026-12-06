// Public links select existing destinations; they never run actions or accept pack paths.
export function publicEntryRoute(url) {
 const values=url.searchParams.getAll('entry');
 if(values.length!==1)return null;
 switch(values[0]){
  case 'practice': return {name:'bank'};
  case 'weekly': return {name:'weekly',returnTo:{name:'home'}};
  case 'guide': return {name:'usageguide'};
  case 'classical': return {name:'classicstudy',returnTo:{name:'home'}};
  case 'technology': return {name:'bank',packVersion:'v3.3.0-launch.1',pickerQuery:'',returnTo:{name:'home'}};
  default: return null;
 }
}
