import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
import {approvedSenders} from '../../../lib/mail-policy';
import {seal,unseal} from '../../../lib/mail-crypto';
import {accessToken,mailbox,collectRows} from '../../../lib/mail-server';
export const runtime='nodejs';
const COOKIE='synq_gmail_connection';
const TTL=60*60*24*30;
const output=(body,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
function cookie(response,value,maxAge,req){response.cookies.set(COOKIE,value,{httpOnly:true,secure:process.env.NODE_ENV==='production'&&req.nextUrl.protocol==='https:',sameSite:'lax',path:'/api/mail',maxAge});return response;}
export async function POST(req){
 try{
  const auth=req.headers.get('authorization')||'';
  if(!auth.startsWith('Bearer '))return output({error:'Sign in to Synq first.'},401);
  if(req.headers.get('origin')&&req.headers.get('origin')!==req.nextUrl.origin)return output({error:'Invalid request origin.'},403);
  const supabase=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const {data:{user},error}=await supabase.auth.getUser(auth.slice(7));
  if(error||!user||user.is_anonymous||!user.email||!user.identities?.some(x=>x.provider==='google'))return output({error:'Sign in with Google first.'},401);
  const key=process.env.SYNQ_TOKEN_KEY,id=process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,secret=process.env.GOOGLE_CLIENT_SECRET;
  const stored=unseal(req.cookies.get(COOKIE)?.value,key);
  const current=stored?.uid===user.id&&stored?.email===user.email.toLowerCase()&&stored?.expires>Date.now()?stored:null;
  const body=await req.json();
  if(body.action==='logout')return cookie(output({ok:true}),'',0,req);
  if(body.action==='disconnect'){
   if(current){const revoked=await fetch('https://oauth2.googleapis.com/revoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({token:current.refreshToken}),cache:'no-store'});if(!revoked.ok&&revoked.status!==400)return output({error:'Could not revoke Google access. Try again or remove access in your Google Account.'},502);}
   return cookie(output({ok:true}),'',0,req);
  }
  if(!id||!secret||!/^[a-f0-9]{64}$/i.test(key||''))return output({error:'Server setup incomplete: add GOOGLE_CLIENT_SECRET and SYNQ_TOKEN_KEY.'},503);
  if(body.action==='connect'){
   if(typeof body.refreshToken!=='string'||!body.refreshToken||body.refreshToken.length>2000)return output({error:'Google did not supply offline access. Reconnect Gmail.',reconnect:true},409);
   const token=await accessToken(body.refreshToken,id,secret);const email=await mailbox(token);
   if(!email||email.toLowerCase()!==user.email.toLowerCase())return output({error:'Gmail account does not match your Synq sign-in.'},403);
   return cookie(output({ok:true}),seal({uid:user.id,email:user.email.toLowerCase(),refreshToken:body.refreshToken,expires:Date.now()+TTL*1000},key),TTL,req);
  }
  if(body.action!=='sync')return output({error:'Unknown action.'},400);
  if(!current)return output({error:'Gmail is not connected on this browser. Reconnect Gmail.',reconnect:true},409);
  const token=await accessToken(current.refreshToken,id,secret);
  const allowed=approvedSenders(process.env.SYNQ_APPROVED_SENDERS||'');
  return output(await collectRows(token,current.email,allowed));
 }catch(e){return output({error:e.reconnect?e.message:/^(Gmail |Google could not|Invalid approved sender)/.test(e.message||'')?e.message:'Mail request failed. Check server configuration or retry.',reconnect:!!e.reconnect},e.reconnect?409:502);}
}
