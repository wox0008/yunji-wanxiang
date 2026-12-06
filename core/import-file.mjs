import {MAX_IMPORT_BYTES} from './privacy.mjs';
export async function readJsonImport(file,{signal,maxBytes=MAX_IMPORT_BYTES}={}){
  if(!file)throw Error('未选择文件');
  if(file.size>maxBytes)throw Error('文件过大，请分批导出后重试');
  if(signal?.aborted)throw Error('已取消导入');
  const buffer=await file.arrayBuffer();
  if(signal?.aborted)throw Error('已取消导入');
  return new Promise((resolve,reject)=>{
    let worker,timer;
    const finish=(error,value)=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);worker?.terminate();error?reject(error):resolve(value);};
    const abort=()=>finish(Error('已取消导入'));
    try{
      worker=new Worker(new URL('./import-worker.mjs',import.meta.url),{type:'module'});
      signal?.addEventListener('abort',abort,{once:true});
      worker.onmessage=({data})=>finish(data.error?Error(data.error):null,data.value);
      worker.onerror=()=>finish(Error('读取未完成，请通过本机网页或 HTTPS 页面重试'));
      timer=setTimeout(()=>finish(Error('文件处理超时，未导入')),30000);
      worker.postMessage({buffer,maxBytes},[buffer]);
    }catch{finish(Error('当前环境无法安全读取文件，请通过本机网页或 HTTPS 页面重试'));}
  });
}
