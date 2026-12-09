import {test} from 'node:test';
import assert from 'node:assert/strict';
import {approvedSenders,metadataAllowed,autoDirectEnabled,publicDirectBody} from '../lib/mail-policy.js';
import {collectRows} from '../lib/mail-server.js';
const email='tester@example.edu', allowed=approvedSenders('@iiitd.ac.in');
const headers=(subject='Campus Robotics Workshop',extra={})=>Object.entries({From:'student@iiitd.ac.in',Subject:subject,...extra}).map(([name,value])=>({name,value}));
test('automatic direct mode requires exact consenting recipient and public-looking topic',()=>{
 assert.equal(autoDirectEnabled(email,email),true);
 assert.equal(autoDirectEnabled(email,'@example.edu'),false);
 assert.equal(autoDirectEnabled(email,'other@example.edu'),false);
 assert.equal(metadataAllowed(headers(),email,allowed),false);
 assert.equal(metadataAllowed(headers(),email,allowed,[],[],null,true),true);
 for(const h of [headers('Private Workshop'),headers('Confidential exam results'),headers('Lunch'),headers('Registration'),headers('Re: Workshop'),headers(undefined,{Sensitivity:'Private'}),headers(undefined,{From:'student@iiitd.ac.in.evil.example'})])assert.equal(metadataAllowed(h,email,allowed,[],[],null,true),false);
 assert.equal(publicDirectBody('All students are invited to register.'),true);
 assert.equal(publicDirectBody('Can you attend a workshop?'),false);
 assert.equal(publicDirectBody('All students invited. Your medical results.'),false);
});
test('mock Gmail: no marker or label needed for opted-in recipient; reject private content and minimise',async()=>{
 const prev=globalThis.fetch,full=[];
 try{
 globalThis.fetch=async url=>{
 const u=new URL(url);
 if(u.pathname.endsWith('/labels'))return Response.json({labels:[]});
 if(u.pathname.endsWith('/messages'))return Response.json({messages:['good','private','sensitive','unrelated','confidential','noDate'].map(id=>({id}))});
 const id=u.pathname.split('/').at(-1);if(u.searchParams.get('format')==='full')full.push(id);
 const h=headers(id==='unrelated'?'Lunch':id==='confidential'?'Confidential quiz':undefined);
 const body=(id==='noDate'?'Event: Robotics Workshop':'Event: Robotics Workshop\nEvent Date: 30 December 2026\nRegistration Deadline: 27 December 2026')+'\n'+(id==='private'?'Can you meet me?':id==='sensitive'?'All students are invited. Confidential medical information.':'All students are invited to register.')+'\nRegistration URL: https://example.edu/?token=fake';
 return Response.json({id,internalDate:'1796788800000',payload:{headers:h,mimeType:'text/plain',body:{data:Buffer.from(body).toString('base64url')}}});};
 const r=await collectRows('mock',email,allowed,'',email);
 assert.deepEqual(full.sort(),['good','noDate','private','sensitive']);
 assert.deepEqual(r.rows.map(x=>x.source_email_id),['good']);
 assert.equal(r.rows[0].title,'Campus Robotics Workshop');assert.equal(r.rows[0].registration_url,null);assert.equal(r.rows[0].details,null);
 full.length=0;const off=await collectRows('mock',email,allowed,'','other@example.edu');assert.equal(off.rows.length,0);assert.equal(full.length,0);
 }finally{globalThis.fetch=prev;}
});
