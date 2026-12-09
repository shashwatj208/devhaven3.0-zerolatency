import {test} from 'node:test';
import assert from 'node:assert/strict';
import {approvedSenders,metadataAllowed,mailQuery} from '../lib/mail-policy.js';
import {collectRows} from '../lib/mail-server.js';
const recipient='tester@example.edu', sender='demo@example.edu', trusted=[sender];
const headers=(from=sender,subject='[SYNQ-DEMO] Coding Workshop',extra={})=>Object.entries({From:from,Subject:subject,...extra}).map(([name,value])=>({name,value}));
test('trusted sender exact match and marker required; private, untrusted and replies rejected',()=>{
 assert.equal(metadataAllowed(headers(),recipient,[],trusted),true);
 for(const h of [headers('other@example.edu'),headers(sender,'Coding Workshop'),headers(sender,'[SYNQ-DEMO] Confidential Workshop'),headers(sender,'Re: [SYNQ-DEMO] Coding Workshop'),headers(sender,undefined,{References:'<reply@example.edu>'}),headers(sender,undefined,{Sensitivity:'Private'})])assert.equal(metadataAllowed(h,recipient,[],trusted),false);
 assert.equal(metadataAllowed(headers(recipient),recipient,[],trusted),true);
 assert.throws(()=>approvedSenders('@example.edu'));
 const q=mailQuery(recipient,[],trusted);assert.ok(q.includes('from:'+recipient)&&q.includes('from:'+sender)&&q.includes('subject:SYNQ-DEMO'));
});
test('live mode does not use trusted demo senders or relax mailing list requirement',()=>{
 const allowed=['events@example.edu'];assert.equal(metadataAllowed(headers(),recipient,allowed,trusted),false);assert.equal(metadataAllowed(headers(allowed[0]),recipient,allowed,trusted),false);assert.equal(metadataAllowed(headers(allowed[0],'Workshop registration',{'List-Id':'<events.example.edu>'}),recipient,allowed,trusted),true);assert.ok(!mailQuery(recipient,allowed,trusted).includes(sender));
});
test('cross-account synthetic import filters before fetching, rejects sensitive bodies, attachments and no-date messages',async()=>{
 const prev=globalThis.fetch,full=[];try{
 globalThis.fetch=async url=>{const u=new URL(url);if(u.pathname.endsWith('/messages'))return Response.json({messages:['good','untrusted','unmarked','sensitive','attachment','no-date','self'].map(id=>({id}))});const id=u.pathname.split('/').at(-1);if(u.searchParams.get('format')==='full')full.push(id);const h=headers(id==='untrusted'?'other@example.edu':id==='self'?recipient:sender,id==='unmarked'?'Coding Workshop':undefined);const body=id==='no-date'?'Workshop registration':('Event: Coding Workshop\nEvent Date: 28 December 2026\nRegistration Deadline: 26 December 2026\nRegistration URL: https://example.edu/?token=synthetic\n'+(id==='sensitive'?'Medical information. Do not share.':''));return Response.json({id,internalDate:'1796788800000',payload:{headers:h,mimeType:'text/plain',body:{data:Buffer.from(body).toString('base64url')},...(id==='attachment'?{filename:'test.pdf'}:{})}});};
 const r=await collectRows('mock',recipient,[],sender);assert.deepEqual(full.sort(),['attachment','good','no-date','self','sensitive']);assert.deepEqual(r.rows.map(x=>x.source_email_id).sort(),['good','self']);const good=r.rows.find(x=>x.source_email_id==='good');assert.equal(good.event_date,'2026-12-28');assert.equal(good.registration_url,null);assert.equal(good.details,null);assert.equal(r.testMode,true);
 }finally{globalThis.fetch=prev;}
});
