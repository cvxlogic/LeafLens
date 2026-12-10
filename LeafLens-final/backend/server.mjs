import {createServer} from 'node:http';
import {initializeApp,applicationDefault} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {predict} from './model/adapter.mjs';

initializeApp({projectId:process.env.FIREBASE_PROJECT_ID,credential:applicationDefault()});
const db=getFirestore(), auth=getAuth();
const fail=(status,message)=>Object.assign(new Error(message),{status});
const send=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
async function readBody(req){
  const chunks=[]; let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>15*1024*1024)throw fail(413,'Scan too large');chunks.push(chunk);}
  try{return JSON.parse(Buffer.concat(chunks).toString());}catch{throw fail(400,'Invalid JSON');}
}
function parsePhoto(p){
  if(!p || typeof p.name!=='string'||p.name.length>255 || typeof p.data!=='string'||p.data.length>13981016) throw fail(400,'Invalid photo');
  const bytes=Buffer.from(p.data,'base64');
  const mime=bytes[0]===255&&bytes[1]===216?'image/jpeg':bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))?'image/png':bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'image/webp':null;
  if(!mime||bytes.length>10485760) throw fail(400,'Use JPG, PNG or WebP up to 10 MB');
  if(typeof p.preview!=='string'||p.preview.length>65000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.preview)) throw fail(400,'Invalid preview');
  return {name:p.name,bytes,mime,preview:p.preview};
}
createServer(async(req,res)=>{
 try{
  if(req.url==='/api/health'&&req.method==='GET')return send(res,200,{ok:true});
  const scan=req.url==='/api/scans'&&req.method==='POST';
  const remove=req.url==='/api/account'&&req.method==='DELETE';
  if(!scan&&!remove)throw fail(404,'Unknown route');
  const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if(!token)throw fail(401,'Sign in first');
  const identity=await auth.verifyIdToken(token,true).catch(()=>{throw fail(401,'Check sign-in and server Firebase credentials');});
  const owner=db.collection('users').doc(identity.uid);
  if(remove){
    if(Date.now()/1000-identity.auth_time>300)throw fail(403,'Sign in again before deleting your account');
    await db.recursiveDelete(owner);await auth.deleteUser(identity.uid);return send(res,200,{deleted:true});
  }
  const body=await readBody(req);
  if(!body||!/^[-a-zA-Z0-9]{16,64}$/.test(body.id)||!Array.isArray(body.photos)||body.photos.length!==1)throw fail(400,'Choose exactly one leaf photo');
  const ref=owner.collection('analyses').doc(body.id);
  const existing=await ref.get();
  if(existing.exists)return send(res,200,{saved:true,detail:existing.get('detail') || 'Scan already saved.'});
  const photo=parsePhoto(body.photos[0]);
  let plantName=null;
  if(body.plantId!=null){
    if(typeof body.plantId!=='string'||!/^[-a-zA-Z0-9]{1,80}$/.test(body.plantId))throw fail(400,'Invalid plant');
    const plant=await owner.collection('plants').doc(body.plantId).get();if(!plant.exists)throw fail(404,'Garden plant missing');plantName=plant.get('name');
  }
  const result=await predict(photo);
  const entry={plantId:body.plantId??null,plantName,name:'Leaf scan · 1 photo',
    photos:[{name:photo.name,imageUrl:photo.preview}],imageUrl:photo.preview,
    ...result,createdAt:FieldValue.serverTimestamp()};
  try {
    await ref.create(entry);
  } catch(error) {
    if(error.code!==6)throw error;
    const saved=await ref.get();
    return send(res,200,{saved:true,detail:saved.get('detail') || 'Scan already saved.'});
  }
  send(res,200,{saved:true,detail:result.detail});
 }catch(e){console.error(e.message);send(res,e.status||500,{error:e.status?e.message:'Could not finish. Check backend credentials and connection.'});}
}).listen(Number(process.env.PORT||8080),'127.0.0.1',()=>console.log('LeafLens API on http://127.0.0.1:'+ (process.env.PORT||8080)));
