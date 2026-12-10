import { auth } from './firebase';
export async function api(path:string,method:string,body?:unknown){
  const token=await auth.currentUser?.getIdToken();
  if(!token) throw new Error('Sign in again.');
  const res=await fetch('/api/'+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  if(!res.ok){const error=await res.json().catch(()=>({}));throw new Error(error.error || 'Could not reach LeafLens backend.');}
  return res.json() as Promise<{detail?: string}>;
}
export async function photoPayload(file: File){
  const bitmap=await createImageBitmap(file);
  const canvas=document.createElement('canvas');
  const ratio=Math.min(1,256/Math.max(bitmap.width,bitmap.height));
  canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
  try{canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);}finally{bitmap.close();}
  const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('Could not read photo'));reader.readAsDataURL(file);});
  return {name:file.name,data,preview:canvas.toDataURL('image/jpeg',0.55)};
}
