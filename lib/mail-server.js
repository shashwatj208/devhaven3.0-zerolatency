import {extract} from './extract.js';
import {mailQuery,metadataAllowed,relevant,minimise,sensitive,trustedDemoSenders,fromAddress,IMPORT_LABEL,autoDirectEnabled,publicDirectBody} from './mail-policy.js';
const BASE='https://gmail.googleapis.com/gmail/v1/users/me';
export const GMAIL_SCOPE='https://www.googleapis.com/auth/gmail.readonly';
export async function accessToken(refreshToken,clientId,clientSecret){
 const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,refresh_token:refreshToken,grant_type:'refresh_token'}),cache:'no-store'});
 const data=await r.json();if(!r.ok||!data.access_token){const e=new Error('Gmail authorization expired or was revoked. Reconnect Gmail.');e.reconnect=data.error==='invalid_grant'||data.error==='invalid_scope';if(!e.reconnect)e.message='Google could not refresh Gmail access. Check server OAuth settings or try again.';throw e;}
 if(data.scope&&!data.scope.split(' ').includes(GMAIL_SCOPE)){const e=new Error('Gmail read-only consent is missing. Reconnect Gmail.');e.reconnect=true;throw e;}
 return data.access_token;
}
async function get(path,token){const r=await fetch(BASE+path,{headers:{Authorization:'Bearer '+token},cache:'no-store'});if(!r.ok){const e=new Error(r.status===401?'Gmail authorization expired. Reconnect Gmail.':r.status===403?'Gmail access denied. Check account permissions and Gmail API.':'Gmail request failed ('+r.status+'). Try again.');e.reconnect=r.status===401;throw e;}return r.json();}
export async function mailbox(token){return (await get('/profile',token)).emailAddress;}
function header(payload,name){return payload?.headers?.find(h=>h.name.toLowerCase()===name.toLowerCase())?.value||'';}
function collect(part,type){if(!part||part.filename)return [];const here=part.mimeType===type&&part.body?.data?[Buffer.from(part.body.data,'base64url').toString('utf8')]:[];return here.concat((part.parts||[]).flatMap(p=>collect(p,type)));}
function bodyText(payload){const plain=collect(payload,'text/plain').join('\n');if(plain.trim())return plain;return collect(payload,'text/html').join('\n').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<\/?(?:div|p|br|li|tr)\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&');}
const HEADERS=['From','Subject','List-Id','List-Post','In-Reply-To','References','Sensitivity','X-Confidentiality'];
function hasAttachment(p){return Boolean(p?.filename||/attachment/i.test(header(p,'Content-Disposition'))||p?.body?.attachmentId||(p?.parts||[]).some(hasAttachment));}
export async function collectRows(token,email,allowed,trustedConfig=process.env.SYNQ_TRUSTED_DEMO_SENDERS||'',directConfig=process.env.SYNQ_AUTO_DIRECT_RECIPIENTS||''){
 // Extra senders apply only in synthetic mode; production mailing-list rules stay unchanged.
 const trusted=allowed.length?[]:trustedDemoSenders(trustedConfig);
 const campus=allowed.includes('@iiitd.ac.in');
 const autoDirect=campus&&autoDirectEnabled(email,directConfig);
 const importLabelId=campus?(await get('/labels',token)).labels?.find(l=>l.type==='user'&&l.name===IMPORT_LABEL)?.id||null:null;
 const q=new URLSearchParams({q:mailQuery(email,allowed,trusted),maxResults:'25'});
 const list=await get('/messages?'+q,token);const rows=[];
 // Verify sender before fetching full body; limited to 25 recent candidate messages per refresh.
 const ids=(list.messages||[]).slice(0,25);
 for(let i=0;i<ids.length;i+=5){
  const batch=await Promise.all(ids.slice(i,i+5).map(async ({id})=>{
   const path='/messages/'+encodeURIComponent(id);
   const params=new URLSearchParams({format:'metadata',fields:campus?'id,labelIds,payload(headers)':'id,payload(headers)'});for(const h of HEADERS)params.append('metadataHeaders',h);
   const meta=await get(path+'?'+params,token);
   if(!metadataAllowed(meta.payload?.headers,email,allowed,trusted,meta.labelIds,importLabelId,autoDirect))return null;
   const m=await get(path+'?format=full',token);const subject=header(m.payload,'Subject');
   if(!metadataAllowed(m.payload?.headers,email,allowed,trusted,m.labelIds,importLabelId,autoDirect)||hasAttachment(m.payload))return null;
   const received=new Date(Number(m.internalDate));if(!Number.isFinite(received.getTime()))return null;
   const body=bodyText(m.payload);if(body.length>30000||sensitive(body))return null;
   const directOnly=!metadataAllowed(m.payload?.headers,email,allowed,trusted,m.labelIds,importLabelId);
   if(directOnly&&!publicDirectBody(body))return null;
   const msg={id:m.id,subject:subject.replace(/^\s*\[SYNQ-DEMO\]\s*/i,''),body,received_at:received.toISOString()};
   const row=extract(msg,'gmail');
   if(directOnly)row.title=msg.subject.slice(0,180);
   // Preserve self-test behaviour; cross-account tests must have an actionable date
   // and use the stricter live-mode minimisation rules.
   const selfDemo=!allowed.length&&fromAddress(header(m.payload,'From'))===email.toLowerCase();
   return relevant(msg,row,selfDemo)?minimise(row,selfDemo):null;
  }));rows.push(...batch.filter(Boolean));
 }
 return {rows:rows.sort((a,b)=>a.received_at.localeCompare(b.received_at)),scanned:ids.length,limited:Boolean(list.nextPageToken),testMode:!allowed.length};
}
