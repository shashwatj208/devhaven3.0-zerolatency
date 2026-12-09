// Only authorised sources. Never run a whole-inbox query.
const EMAIL=/^[a-z0-9.!#$%&'*+\/=^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const DOMAIN=/^@[a-z0-9.-]+\.[a-z]{2,}$/i;
const TERMS=/\b(hackathon|workshop|competition|contest|internship|scholarship|seminar|webinar|registration|register|assignment|homework|quiz|exam|examination|lecture|tutorial|timetable|deadline|campus event|club event|submission)\b/i;
export function approvedSenders(value=''){
 const entries=String(value).split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
 if(entries.length>20||entries.some(s=>!(EMAIL.test(s)||DOMAIN.test(s))||/[{}"\\]/.test(s)))throw new Error('Invalid approved sender configuration.');
 return [...new Set(entries)];
}
export function fromAddress(from=''){
 const match=String(from).match(/<([^<>]+)>\s*$/);const email=(match?match[1]:String(from)).trim().toLowerCase();
 return EMAIL.test(email)?email:'';
}
export function permits(from,subject,email,allowed){
 const addr=fromAddress(from); if(!addr)return false;
 if(!allowed.length)return addr===email.toLowerCase()&&/\[SYNQ-DEMO\]/i.test(subject);
 return allowed.some(s=>s[0]==='@'?addr.endsWith(s):addr===s);
}
export function mailQuery(email,allowed){
 if(!EMAIL.test(email)||/[{}"\\]/.test(email))throw new Error('Invalid mailbox identity.');
 if(!allowed.length)return `newer_than:30d from:${email} subject:SYNQ-DEMO -in:trash -in:spam`;
 return `newer_than:30d {${allowed.map(s=>'from:'+s.replace(/^@/,'')).join(' ')}} -in:trash -in:spam`;
}
export function relevant(message,row,demo){
 if(demo)return true;
 return (row.category==='opportunity'||row.category==='academic'||TERMS.test(message.subject||''))&& (Boolean(row.event_date||row.registration_deadline||row.due_date)||TERMS.test(message.subject||''));
}
