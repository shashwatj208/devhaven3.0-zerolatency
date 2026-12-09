import {manualVenue} from './item-extras.js';
export const ITEM_STATUSES={new:'Not decided / Pending',interested:'Interested',registered:'Registered',participated:'Participated',completed:'Completed',ignored:'Not interested'};
export const ITEM_CATEGORIES=['opportunity','academic'];
export function manualItem({title,date,category,status='new',venue=''},id,now=new Date()){
 const clean=String(title||'').trim();
 if(!clean||clean.length>180)throw new Error('Enter a title of 1–180 characters.');
 if(!ITEM_CATEGORIES.includes(category))throw new Error('Choose an event or academic task.');
 if(!Object.hasOwn(ITEM_STATUSES,status))throw new Error('Choose a valid status.');
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date.startsWith('0000'))throw new Error('Choose a valid date.');
 const parsed=new Date(date+'T00:00:00Z');
 if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date)throw new Error('Choose a valid date.');
 if(typeof id!=='string'||!/^manual:[a-zA-Z0-9-]{1,100}$/.test(id))throw new Error('Invalid manual item ID.');
 return {row:{source_id:id,source:'manual',source_email_id:'manual',title:clean,category,venue:manualVenue(venue),added_at:now.toISOString(),event_date:category==='opportunity'?date:null,registration_deadline:null,due_date:category==='academic'?date:null,registration_text:null,due_text:null,registration_url:null,details:null,received_at:now.toISOString()},preference:{source_id:id,is_important:false,status}};
}
export function withoutDeleted(rows,deleted=[]){const ids=new Set(deleted);return rows.filter(r=>!ids.has(r.source_id));}
export function removeLocalItem(current,id){return {...current,items:current.items.filter(r=>r.source_id!==id),preferences:current.preferences.filter(r=>r.source_id!==id),deleted:[...new Set([...(current.deleted||[]),id])]};}
