import {createClient} from '@supabase/supabase-js';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const client=url&&key?createClient(url,key):null;
const LOCAL='synq-demo-v1';
function local(){return JSON.parse(localStorage.getItem(LOCAL)||'{"items":[],"preferences":[]}');}
function save(value){localStorage.setItem(LOCAL,JSON.stringify(value));}
function checked(result){if(result.error)throw new Error(result.error.message);return result.data;}
let pending;
async function user(){
 if(!pending) pending=(async()=>{
  const session=checked(await client.auth.getSession()).session;
  if(session) return session.user.id;
  return checked(await client.auth.signInAnonymously()).user.id;
 })().catch(e=>{pending=null;throw e;});
 return pending;
}
export const cloudConfigured=!!client;
export async function load(useCloud){
 if(!useCloud) return local();
 const id=await user();
 const items=checked(await client.from('items').select('*').eq('user_id',id));
 const preferences=checked(await client.from('preferences').select('*').eq('user_id',id));
 return {items,preferences};
}
export async function merge(rows,useCloud){
 const current=await load(useCloud), map=new Map(current.items.map(r=>[r.source_id,r]));
 for(const row of rows){const prior=map.get(row.source_id);if(!prior||prior.received_at<=row.received_at)map.set(row.source_id,row);}
 if(!useCloud){save({...current,items:[...map.values()]});return;}
 const id=await user(), changed=[...map.values()].filter(r=>rows.some(x=>x.source_id===r.source_id)&&r!==current.items.find(x=>x.source_id===r.source_id));
 if(changed.length) checked(await client.from('items').upsert(changed.map(r=>({...r,user_id:id})),{onConflict:'user_id,source_id'}));
}
export async function preference(source_id,values,useCloud){
 const current=await load(useCloud), old=current.preferences.find(r=>r.source_id===source_id);
 const row={source_id,is_important:false,status:'new',...old,...values};
 if(!useCloud){save({...current,preferences:[...current.preferences.filter(r=>r.source_id!==source_id),row]});return;}
 checked(await client.from('preferences').upsert({...row,user_id:await user()},{onConflict:'user_id,source_id'}));
}
