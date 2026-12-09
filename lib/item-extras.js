// Only recognise bounded, public-style venue names in automatically imported mail.
// Never copy an arbitrary address, URL, phone number or free-form venue paragraph.
const CAMPUS_VENUE=/^(?:(?:LHC|R\s*&\s*D|RND|CSE|ECE|AC|B|C|D|A|S)\s*[- ]?\d{1,4}[A-Z]?|(?:room|lab|lecture hall|seminar hall|classroom|auditorium)\s*[- ]?\d{1,4}[A-Z]?|(?:main |mini |campus )?auditorium|(?:main |campus )?library|lecture hall complex|student activity centre|sports complex|online|virtual|zoom|google meet|microsoft teams|IIIT Delhi(?: campus)?)$/i;
export function publicVenue(raw){
 const v=String(raw||'').normalize('NFKC').trim().replace(/[ \t]+/g,' ');
 return v.length<=80&&CAMPUS_VENUE.test(v)?v:null;
}
export function manualVenue(raw){
 const v=String(raw||'').trim();
 if(v.length>120||/[\r\n\x00-\x1f]/.test(v))throw new Error('Venue must be at most 120 characters on one line.');
 return v||null;
}
export function venueFor(row){return row.venue_override??row.venue??null;}
export function recentItems(rows,now=Date.now(),days=7){
 const earliest=now-days*86400000;
 return rows.filter(r=>{const t=Date.parse(r.added_at||r.received_at);return Number.isFinite(t)&&t>=earliest&&t<=now;}).sort((a,b)=>Date.parse(b.added_at||b.received_at)-Date.parse(a.added_at||a.received_at));
}
