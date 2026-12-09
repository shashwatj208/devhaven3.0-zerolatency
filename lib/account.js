import {client} from './store.js';
const SCOPE='https://www.googleapis.com/auth/gmail.readonly';
export async function mailRequest(action,extra={},session){
 if(!session){const result=await client.auth.getSession();if(result.error)throw result.error;session=result.data.session;}
 if(!session||session.user.is_anonymous)throw new Error('Sign in first.');
 const r=await fetch('/api/mail',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action,...extra}),cache:'no-store'});
 const data=await r.json();if(!r.ok){const e=new Error(data.error||'Mail request failed.');e.reconnect=!!data.reconnect;throw e;}return data;
}
let boot;
export function startAccount(){
 if(!boot)boot=(async()=>{
  if(!client)return {user:null};
  const url=new URL(window.location.href);const code=url.searchParams.get('code');
  const authError=url.searchParams.get('error_description')||url.searchParams.get('error');
  if(code||authError){history.replaceState(null,'',url.pathname);if(authError)throw new Error('Google sign-in did not complete. Try again.');}
  if(code){const {data,error}=await client.auth.exchangeCodeForSession(code);if(error)throw error;const session=data.session;let warning='';try{await mailRequest('connect',{refreshToken:session.provider_refresh_token||''},session);}catch(e){warning=e.message;}return {user:session.user,warning};}
  const {data,error}=await client.auth.getSession();if(error)throw error;
  return {user:data.session&&!data.session.user.is_anonymous?data.session.user:null};
 })().catch(e=>({user:null,warning:e.message}));
 return boot;
}
export async function signIn(){if(!client)throw new Error('Supabase is not configured.');
 const {data}=await client.auth.getSession();if(data.session?.user?.is_anonymous)await client.auth.signOut({scope:'local'});
 const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin+'/',scopes:SCOPE,queryParams:{access_type:'offline',prompt:'consent'}}});if(error)throw error;
}
export async function signOut(){try{await mailRequest('logout');}catch{}const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;boot=null;}
