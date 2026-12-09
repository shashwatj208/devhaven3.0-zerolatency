// Strict default: explicitly approved announcement mailboxes, never whole domains.
const EMAIL=/^[a-z0-9.!#$%&'*+\/=^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const TERMS=/\b(hackathon|workshop|competition|contest|internship|scholarship|seminar|webinar|registration|register|assignment|homework|quiz|exam|examination|lecture|tutorial|timetable|deadline|campus event|club event|submission|coding challenge)\b/i;
const SENSITIVE=/\b(confidential|strictly private|personal and confidential|private correspondence|do not (?:forward|share|distribute)|not for distribution|one[- ]time (?:password|code|passcode)|otp|password|passcode|verification code|reset link|login code|security alert|bank account|bank statement|credit card|debit card|payment receipt|salary|medical|health record|diagnosis|prescription|counsell?ing|disciplinary|misconduct|complaint|individual (?:grade|result|marks)|(?:your|my) (?:grades?|marks?|results?|score|cgpa|gpa)|grade report|grade sheet|marksheet|transcript|aadhaar|aadhar|passport|student record)\b/i;
const REPLY=/^\s*(?:re|fw|fwd)\s*:/i;
const normalize=s=>String(s||'').normalize('NFKC').replace(/[\u200b-\u200f\u2060\ufeff]/g,'');
export function sensitive(value){return SENSITIVE.test(normalize(value));}
export function approvedSenders(value=''){
 const entries=String(value).split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
 if(entries.length>20||entries.some(s=>!EMAIL.test(s)||/[{}"\\]/.test(s)))throw new Error('Invalid approved sender configuration. Use exact authorised announcement email addresses, not an entire domain.');
 return [...new Set(entries)];
}
export function fromAddress(from=''){
 const match=String(from).match(/<([^<>]+)>\s*$/);const email=(match?match[1]:String(from)).trim().toLowerCase();return EMAIL.test(email)?email:'';
}
export function permits(from,subject,email,allowed,trusted=[]){
 const addr=fromAddress(from);if(!addr||sensitive(subject)||REPLY.test(subject))return false;
 if(!allowed.length)return (addr===email.toLowerCase()||trusted.includes(addr))&&/^\s*\[SYNQ-DEMO\]/i.test(subject);
 return allowed.includes(addr)&&TERMS.test(normalize(subject));
}
export function mailQuery(email,allowed,trusted=[]){
 if(!EMAIL.test(email)||/[{}"\\]/.test(email))throw new Error('Invalid mailbox identity.');
 if(!allowed.length){
  const senders=[...new Set([email.toLowerCase(),...trusted])];
  return `newer_than:30d {${senders.map(s=>'from:'+s).join(' ')}} subject:SYNQ-DEMO -in:trash -in:spam -has:attachment`;
 }
 return `newer_than:30d {${allowed.map(s=>'from:'+s).join(' ')}} -in:trash -in:spam -has:attachment`;
}
// Mailing-list headers are a conservative signal, not proof of public content or sender authenticity.
export function metadataAllowed(headers,email,allowed,trusted=[]){
 const h=name=>String(headers?.find(x=>x.name.toLowerCase()===name.toLowerCase())?.value||'');
 if(!permits(h('From'),h('Subject'),email,allowed,trusted))return false;
 if(h('In-Reply-To')||h('References')||sensitive(h('Sensitivity'))||sensitive(h('X-Confidentiality'))||/\b(private|personal|confidential)\b/i.test(h('Sensitivity')+' '+h('X-Confidentiality')))return false;
 return !allowed.length||Boolean(h('List-Id').trim()||h('List-Post').trim());
}
export function relevant(message,row,demo){
 if(sensitive(message.subject)||sensitive(message.body))return false;
 if(demo)return true;
 return (row.category==='opportunity'||row.category==='academic')&&Boolean(row.event_date||row.registration_deadline||row.due_date);
}
// No copied date phrases, free-form details or possibly personalised URLs in live mode.
export function minimise(row,demo){
 if(demo)return row;
 if(sensitive(row.title)||/\b[^\s@]+@[^\s@]+\.[a-z]{2,}\b|\b\d{10,}\b/i.test(row.title))return null;
 return {...row,registration_text:null,due_text:null,registration_url:null,details:null};
}
