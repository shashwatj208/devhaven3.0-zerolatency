import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trustedDemoSenders,approvedSenders,metadataAllowed,mailQuery} from '../lib/mail-policy.js';
import {collectRows} from '../lib/mail-server.js';
const recipient='test@example.edu',domain='@iiitd.ac.in',sender='student@iiitd.ac.in';
const headers=(from=sender,subject='[SYNQ-DEMO] Campus Workshop',extra={})=>Object.entries({From:from,Subject:subject,...extra}).map(([name,value])=>({name,value}));
test('campus demo accepts exact domain with marker; rejects lookalikes, sensitive subjects and replies',()=>{
 const trusted=trustedDemoSenders(domain);
 for(const addr of [sender,'other@IIITD.AC.IN','Student <student@iiitd.ac.in>'])assert.equal(metadataAllowed(headers(addr),recipient,[],trusted),true);
 for(const h of [headers('student@iiitd.ac.in.example.com'),headers('student@fakeiiitd.ac.in'),headers('student@sub.iiitd.ac.in'),headers(sender,'Campus Workshop'),headers(sender,'[SYNQ-DEMO] Confidential Workshop'),headers(sender,undefined,{References:'<reply@example.edu>'})])assert.equal(metadataAllowed(h,recipient,[],trusted),false);
 assert.equal(metadataAllowed(headers(recipient),recipient,[],trusted),true);
 assert.throws(()=>trustedDemoSenders('@other.edu'));assert.deepEqual(approvedSenders(domain),[domain]);
 const q=mailQuery(recipient,[],trusted);assert.ok(q.includes('from:iiitd.ac.in')&&q.includes('subject:SYNQ-DEMO'));
});
test('campus demo does not change production approval rules',()=>{
 const trusted=trustedDemoSenders(domain),allowed=['events@iiitd.ac.in'];
 assert.equal(metadataAllowed(headers(),recipient,allowed,trusted),false);
 assert.equal(metadataAllowed(headers(allowed[0],'Workshop registration'),recipient,allowed,trusted),false);
 assert.equal(metadataAllowed(headers(allowed[0],'Workshop registration',{'List-Id':'<events.iiitd.ac.in>'}),recipient,allowed,trusted),true);
});
test('mock cross-account campus import skips unmarked and unrelated senders before body fetch, rejects sensitive body, minimises accepted data',async()=>{
 const prev=globalThis.fetch,full=[];
 try{
 globalThis.fetch=async url=>{const u=new URL(url);if(u.pathname.endsWith('/messages'))return Response.json({messages:['good','other','unmarked','sensitive'].map(id=>({id}))});const id=u.pathname.split('/').at(-1);if(u.searchParams.get('format')==='full')full.push(id);const h=headers(id==='other'?'student@other.edu':sender,id==='unmarked'?'Campus Workshop':undefined);const body='Event: Campus Workshop\nEvent Date: 28 December 2026\nRegistration Deadline: 26 December 2026\nRegistration URL: https://example.edu/?token=synthetic\n'+(id==='sensitive'?'Confidential medical information.':'');return Response.json({id,internalDate:'1796788800000',payload:{headers:h,mimeType:'text/plain',body:{data:Buffer.from(body).toString('base64url')}}});};
 const r=await collectRows('mock',recipient,[],domain);assert.deepEqual(full.sort(),['good','sensitive']);assert.equal(r.rows.length,1);assert.equal(r.rows[0].source_email_id,'good');assert.equal(r.rows[0].registration_url,null);assert.equal(r.rows[0].details,null);
 }finally{globalThis.fetch=prev;}
});
