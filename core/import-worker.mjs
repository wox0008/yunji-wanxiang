import {parseImportedJson} from './privacy.mjs';
self.onmessage=({data})=>{
  try{self.postMessage({value:parseImportedJson(new TextDecoder('utf-8',{fatal:true}).decode(data.buffer),{maxBytes:data.maxBytes})});}
  catch{self.postMessage({error:'文件格式、容量或结构不符合要求，未导入'});}
};
