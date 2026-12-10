import {useEffect,useState} from 'react';
import {collection,collectionGroup,addDoc,onSnapshot,query,orderBy,limit,serverTimestamp} from 'firebase/firestore';
import {db} from '../lib/firebase';
export default function Community({uid,onClose}:{uid:string;onClose:()=>void}){
 const [posts,setPosts]=useState<{id:string;text:string}[]>([]),[draft,setDraft]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>onSnapshot(query(collectionGroup(db,'gardenPosts'),orderBy('createdAt','desc'),limit(20)),snapshot=>setPosts(snapshot.docs.map(d=>({id:d.ref.path,text:String(d.get('text'))}))),()=>setNotice('Could not load posts. Check Firestore rules and the collection group index.')),[]);
 return <dialog open className="ll-settings" style={{position:'fixed',inset:'10% 0 auto',margin:'auto',zIndex:100,height:'auto',maxHeight:'80vh'}}><header className="ll-settings-header"><h2>Community garden notes</h2><button onClick={onClose}>Close</button></header><form onSubmit={async e=>{e.preventDefault();if(!draft.trim()||busy)return;setBusy(true);try{await addDoc(collection(db,'users',uid,'gardenPosts'),{text:draft.trim(),createdAt:serverTimestamp()});setDraft('');setNotice('Posted.');}catch{setNotice('Could not post.');}finally{setBusy(false);}}}><label>Share a note with signed-in gardeners<textarea required maxLength={500} value={draft} onChange={e=>setDraft(e.target.value)}/></label><button disabled={busy}>Post</button></form><p role="status">{notice}</p>{posts.map(p=><p key={p.id}>{p.text}</p>)}</dialog>;
}
