// Small supervised text classifier, trained only on invented phrases.
const training = {
 opportunity:['hackathon registration competition team prize','workshop event register participants','internship opportunity application deadline','club event festival volunteering','coding contest registration'],
 academic:['assignment homework submission marks','quiz exam test syllabus','lecture class timetable tutorial','course lab practical deadline','mathematics quiz programming assignment']
};
const words = s => (s.toLowerCase().match(/[a-z]+/g)||[]);
export function classify(text) {
 const vocab = new Set(Object.values(training).flat().flatMap(words));
 const tokens = words(text).filter(w=>vocab.has(w));
 if (!tokens.length) return 'announcement';
 const scores = Object.entries(training).map(([label,examples])=>{
   const all=examples.flatMap(words), count={};
   for(const w of all) count[w]=(count[w]||0)+1;
   return [label,tokens.reduce((s,w)=>s+Math.log(((count[w]||0)+1)/(all.length+vocab.size)),0)];
 }).sort((a,b)=>b[1]-a[1]);
 return scores[0][1]-scores[1][1] < 0.3 ? 'announcement' : scores[0][0];
}
function field(body,names){
 for(const line of body.split(/\r?\n/)){
   const idx=line.indexOf(':'); if(idx<0) continue;
   if(names.includes(line.slice(0,idx).trim().toLowerCase())) return line.slice(idx+1).trim();
 } return '';
}
export function dateOnly(text){
 const m=text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/); if(!m) return null;
 const iso=m[0], d=new Date(iso+'T00:00:00Z');
 return !isNaN(d.getTime()) && d.toISOString().slice(0,10)===iso ? iso : null;
}
function safeUrl(value){
 try {const u=new URL(value); return u.protocol==='https:' ? u.href : null;} catch{return null;}
}
export function extract(message, source='demo'){
 const body=String(message.body||''), subject=String(message.subject||'Untitled');
 const explicit=field(body,['event id','task id']);
 const stable=explicit && /^[a-zA-Z0-9_-]{1,80}$/.test(explicit) ? explicit.toLowerCase() : message.id;
 const event=field(body,['event date','date']);
 const registration=field(body,['register by','registration deadline']);
 const due=field(body,['due','due date','submission deadline']);
 let category=classify(subject+' '+body.slice(0,1000));
 if(field(body,['event id'])||registration||event) category='opportunity';
 else if(field(body,['task id'])||due) category='academic';
 const received=new Date(message.received_at);
 return {source_id:source+':'+stable,source,source_email_id:message.id,
 title:(field(body,['title'])||subject).slice(0,180),category,
 event_date:dateOnly(event),registration_deadline:dateOnly(registration),due_date:dateOnly(due),
 registration_text:registration.slice(0,120)||null,due_text:due.slice(0,120)||null,
 registration_url:safeUrl(field(body,['registration url','registration link'])),
 details:field(body,['team size']).slice(0,120)||null,
 received_at:isNaN(received.getTime())?new Date().toISOString():received.toISOString()};
}
