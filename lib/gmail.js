const BASE='https://gmail.googleapis.com/gmail/v1/users/me';
export const SCOPE='https://www.googleapis.com/auth/gmail.readonly';
export function authorize(){
 return new Promise((resolve,reject)=>{
  const id=process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if(!id) return reject(new Error('Google client ID missing. Use sample mode.'));
  if(!window.google?.accounts?.oauth2) return reject(new Error('Google script not ready. Try again.'));
  const client=window.google.accounts.oauth2.initTokenClient({client_id:id,scope:SCOPE,
   callback:r=>r.error||!r.access_token?reject(new Error(r.error||'No token')):resolve(r.access_token),
   error_callback:e=>reject(new Error(e.type||'Google popup failed'))});
  client.requestAccessToken({prompt:'select_account'});
 });
}
async function get(path,token){
 const r=await fetch(BASE+path,{headers:{Authorization:'Bearer '+token}});
 if(!r.ok) throw new Error('Gmail HTTP '+r.status+'; check permissions or reconnect.');
 return r.json();
}
function decode(data){
 if(!data) return '';
 const base=data.replace(/-/g,'+').replace(/_/g,'/');
 return new TextDecoder().decode(Uint8Array.from(atob(base),c=>c.charCodeAt(0)));
}
function collect(part, type){
 if(!part || part.filename) return [];
 const here=part.mimeType===type && part.body?.data ? [decode(part.body.data)] : [];
 return here.concat((part.parts||[]).flatMap(p=>collect(p,type)));
}
function bodyText(payload){
 const plain=collect(payload,'text/plain').join('\n'); if(plain.trim()) return plain;
 // No HTML is inserted into the live page; only plain text is used.
 return collect(payload,'text/html').join('\n').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<\/?(?:div|p|br|li|tr)\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&');
}
export async function fetchDemoMail(token){
 // Only the explicitly labelled synthetic test messages are fetched.
 const q=new URLSearchParams({q:'label:SYNQ-DEMO newer_than:30d',maxResults:'20'});
 const listed=await get('/messages?'+q,token);
 const results=[];
 for(const item of listed.messages||[]){
  const m=await get('/messages/'+encodeURIComponent(item.id)+'?format=full',token);
  const subject=m.payload?.headers?.find(h=>h.name.toLowerCase()==='subject')?.value||'Untitled';
  const date=new Date(Number(m.internalDate));
  results.push({id:m.id,subject,body:bodyText(m.payload),received_at:date.toISOString()});
 }
 return results.sort((a,b)=>a.received_at.localeCompare(b.received_at));
}
