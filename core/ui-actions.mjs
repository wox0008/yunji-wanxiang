// Compatibility for existing declarative controls, without inline JavaScript,
// eval, arbitrary property access, or calls outside an explicit handler map.
export function parseAction(source,element){
  if(typeof source!=='string'||source.length>16384)throw Error('INVALID_ACTION');
  let text=source.trim(),stop=false;
  if(text.startsWith('event.stopPropagation();')){stop=true;text=text.slice(24).trim();}
  const guard=/^if\(this\.(value|open)\)/.exec(text);
  if(guard)text=text.slice(guard[0].length).trim();
  let i=0;
  const fail=()=>{throw Error('INVALID_ACTION');};
  const ws=()=>{while(/\s/.test(text[i]||'')&&i<text.length)i++;};
  function take(c){ws();if(text[i]!==c)fail();i++;}
  function identifier(){ws();const m=/^[A-Za-z_$][\w$]*/.exec(text.slice(i));if(!m)fail();i+=m[0].length;return m[0];}
  function string(){
    const quote=text[i++];let out='';
    while(i<text.length){let c=text[i++];if(c===quote)return out;
      if(c==='\\'){
        c=text[i++];const escapes={n:'\n',r:'\r',t:'\t',b:'\b',f:'\f','\\':'\\',"'":"'",'"':'"','/':'/'};
        if(c==='u'){const hex=text.slice(i,i+4);if(!/^[0-9a-f]{4}$/i.test(hex))fail();out+=String.fromCharCode(parseInt(hex,16));i+=4;}
        else if(Object.hasOwn(escapes,c))out+=escapes[c];else fail();
      }else {if(c==='\n'||c==='\r')fail();out+=c;}
    }fail();
  }
  function atom(depth){
    if(depth>32)fail();ws();const c=text[i];
    if(c==='"'||c==="'")return string();
    if(c==='['){i++;const out=[];ws();if(text[i]!==']')while(true){out.push(value(depth+1));ws();if(text[i]!==',')break;i++;}take(']');return out;}
    if(c==='{'){i++;const out={};ws();if(text[i]!=='}')while(true){
      ws();const key=['"',"'"].includes(text[i])?string():identifier();
      if(['__proto__','constructor','prototype'].includes(key))fail();take(':');out[key]=value(depth+1);ws();if(text[i]!==',')break;i++;
    }take('}');return out;}
    const number=/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(i));
    if(number){i+=number[0].length;const n=Number(number[0]);if(!Number.isFinite(n))fail();return n;}
    const name=identifier();
    if(name==='true')return true;if(name==='false')return false;if(name==='null')return null;
    if(name==='Number'){take('(');const v=value(depth+1);take(')');if(typeof v==='object')fail();const n=Number(v);if(!Number.isFinite(n))fail();return n;}
    if(name!=='this')fail();
    if(text[i]!=='.')return element;
    i++;const prop=identifier();
    if(prop==='value'||prop==='checked'||prop==='open')return element?.[prop];
    if(prop==='dataset'){take('.');if(identifier()!=='caseId')fail();return element?.dataset?.caseId;}
    fail();
  }
  function value(depth){let left=atom(depth);ws();while(text[i]==='+'){i++;const right=atom(depth+1);if(typeof left==='object'||typeof right==='object')fail();left=left+right;ws();}return left;}
  let name=identifier();
  if(name==='window'){take('.');if(identifier()!=='print')fail();name='window.print';}
  take('(');const args=[];ws();if(text[i]!==')')while(true){args.push(value(0));ws();if(text[i]!==',')break;i++;}take(')');ws();if(i!==text.length)fail();
  return {name,args,stop,skip:!!guard&&!element?.[guard[1]]};
}
export function runAction(source,element,event,handlers){
  const call=parseAction(source,element);
  if(!Object.hasOwn(handlers,call.name)||typeof handlers[call.name]!=='function')throw Error('UNKNOWN_ACTION');
  if(call.skip)return;
  if(call.stop)event.stopPropagation();
  return handlers[call.name](...call.args);
}
export function installUiActions(handlers,doc=document,onError=()=>{}){
  const allowed=Object.freeze({...handlers});
  for(const type of ['click','change','input','blur','toggle','submit','keydown'])doc.addEventListener(type,event=>{
    const path=event.composedPath();
    // Blur and toggle are captured at the document but belong to their target only.
    const targets=type==='blur'||type==='toggle'?path.slice(0,1):path;
    for(const element of targets){
      if(element===doc)break;
      const source=element?.getAttribute?.('data-ui-'+type);if(!source||element.disabled)continue;
      try{const result=runAction(source,element,event,allowed);if(result===false)event.preventDefault();if(result?.catch)result.catch(()=>onError());}
      catch{onError();}
      if(event.cancelBubble)break;
    }
  },true);
}
