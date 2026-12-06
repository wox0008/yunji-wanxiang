// WOX — AGPL-3.0-only. No network, storage or password persistence.
export const APP_STORAGE_KEYS=Object.freeze(['xiaowo-practice-app-r9','xiaowo-practice-proto-r8',
  'xiaowo-time-settings','xiaowo-school-settings','xiaowo-proto-sound','xiaowo-cloud-session','xiaowo-intro-exposure-v1']);
export const MAX_IMPORT_BYTES=48*1024*1024;
const MAX_BACKUP_BYTES=32*1024*1024, ITERATIONS=600000;
const SCHEMA='YunjiEncryptedBackup_v1';
const encode=new TextEncoder(),decode=new TextDecoder('utf-8',{fatal:true});
const aad=encode.encode(SCHEMA+'|AES-256-GCM|PBKDF2-SHA256|'+ITERATIONS);

export function parseImportedJson(text,{maxBytes=MAX_IMPORT_BYTES}={}) {
  if(typeof text!=='string'||encode.encode(text).byteLength>maxBytes)throw Error('文件过大，请分批导出后重试');
  let value;try{value=JSON.parse(text);}catch{throw Error('JSON 解析失败');}
  const pending=[[value,0]];let count=0;
  while(pending.length){
    const [row,depth]=pending.pop();if(++count>1000000)throw Error('文件条目过多');
    if(depth>80)throw Error('文件嵌套层级过深');
    if(!row||typeof row!=='object')continue;
    for(const key of Object.keys(row)){
      if(['__proto__','constructor','prototype'].includes(key))throw Error('文件含危险字段，未导入');
      pending.push([row[key],depth+1]);
    }
  }
  return value;
}
function cryptoApi(){if(!globalThis.crypto?.subtle)throw Error('加密备份需要 HTTPS 或本机安全环境；未改为明文导出');return globalThis.crypto;}
function passwordBytes(password,creating){
  if(typeof password!=='string'||password.length>1024||(creating?password.length<12:!password.length))
    throw Error(creating?'密码至少 12 个字符，最多 1024 个字符':'请输入备份密码');
  return encode.encode(password);
}
function toBase64(bytes){
  let text='';for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(text);
}
function fromBase64(text,min,max){
  if(typeof text!=='string'||text.length>Math.ceil(max/3)*4||!text.length||text.length%4!==0||
      !/^[A-Za-z0-9+/]*={0,2}$/.test(text))throw Error('不支持的加密格式');
  let raw;try{raw=atob(text);}catch{throw Error('不支持的加密格式');}
  if(raw.length<min||raw.length>max)throw Error('不支持的加密格式');
  return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
async function derive(password,salt,usage,creating=false){
  const api=cryptoApi(),bytes=passwordBytes(password,creating);
  try{
    const base=await api.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveKey']);
    return await api.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},base,{name:'AES-GCM',length:256},false,[usage]);
  }finally{bytes.fill(0);}
}
export const isEncryptedBackup=value=>value?.schema===SCHEMA;
export async function encryptBackup(value,password){
  const api=cryptoApi(),text=JSON.stringify(value);
  parseImportedJson(text,{maxBytes:MAX_BACKUP_BYTES});passwordBytes(password,true).fill(0);
  const salt=api.getRandomValues(new Uint8Array(16)),iv=api.getRandomValues(new Uint8Array(12));
  const key=await derive(password,salt,'encrypt',true),plain=encode.encode(text);
  try{
    const encrypted=await api.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,plain);
    return {schema:SCHEMA,algorithm:'AES-256-GCM',kdf:'PBKDF2-SHA256',iterations:ITERATIONS,
      salt:toBase64(salt),iv:toBase64(iv),ciphertext:toBase64(new Uint8Array(encrypted))};
  }finally{plain.fill(0);}
}
export async function decryptBackup(envelope,password){
  if(!isEncryptedBackup(envelope)||envelope.algorithm!=='AES-256-GCM'||envelope.kdf!=='PBKDF2-SHA256'||
      envelope.iterations!==ITERATIONS)throw Error('不支持的加密格式');
  const salt=fromBase64(envelope.salt,16,16),iv=fromBase64(envelope.iv,12,12);
  const ciphertext=fromBase64(envelope.ciphertext,17,MAX_BACKUP_BYTES+16);
  const key=await derive(password,salt,'decrypt');let plain;
  try{plain=new Uint8Array(await cryptoApi().subtle.decrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,ciphertext));}
  catch{throw Error('密码错误或文件已损坏');}
  try{return parseImportedJson(decode.decode(plain),{maxBytes:MAX_BACKUP_BYTES});}
  finally{plain.fill(0);}
}
export function clearAppStorage(storage,expectedBook){
  if(storage.getItem(APP_STORAGE_KEYS[0])!==expectedBook)throw Error('本机记录已变动，请先载入最新记录');
  const snapshot=APP_STORAGE_KEYS.map(key=>[key,storage.getItem(key)]),removed=[];
  try{
    for(const [key,value]of snapshot){
      if(storage.getItem(key)!==value)throw Error('本机记录已变动，未完成清除');
      if(value!==null){storage.removeItem(key);removed.push([key,value]);}
    }
  }catch(error){
    for(const [key,value]of removed.reverse())try{if(storage.getItem(key)===null)storage.setItem(key,value);}catch{}
    throw error;
  }
  return removed.length;
}
