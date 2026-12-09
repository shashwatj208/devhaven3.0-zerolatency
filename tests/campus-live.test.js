import {test} from 'node:test';
import assert from 'node:assert/strict';
import {approvedSenders,metadataAllowed,mailQuery} from '../lib/mail-policy.js';
import {collectRows} from '../lib/mail-server.js';
const email='tester@example.edu', sender='student@iiitd.ac.in', allowed=approvedSenders('@iiitd.ac.in'), label='Label_123';
const headers=(subject='Campus Coding Workshop',extra={})=>Object.entries({From:sender,Subject:subject,...extra}).map(([name,value])=>({name,value}));
test('marker-free campus mode requires institutional list or recipient-selected label',()=>{
 assert.equal(metadataAllowed(headers(),email,allowed),false);
 assert.equal(metadataAllowed(headers(),email,allowed,[],[label],label),true);
 assert.equal(metadataAllowed(headers(),email,allowed,[],['STARRED'],label),false);
 assert.equal(metadataAllowed(headers(undefined,{'List-Id':'Campus <events.iiitd.ac.in>'}),email,allowed),true);
 assert.equal(metadataAllowed(headers(undefined,{'List-Id':'<events.iiitd.ac.in.evil.example>'}),email,allowed),false);
 assert.equal(metadataAllowed(headers(undefined,{From:'student@iiitd.ac.in.evil.example'}),email,allowed,[],[label],label),false);
 assert.equal(metadataAllowed(headers('Confidential exam results'),email,allowed,[],[label],label),false);
 assert.equal(metadataAllowed(headers(undefined,{Sensitivity:'Private'}),email,allowed,[],[label],label),false);
 assert.equal(metadataAllowed(headers('Re: Campus Workshop'),email,allowed,[],[label],label),false);
 assert.equal(metadataAllowed(headers('Lunch'),email,allowed,[],[label],label),false);
 assert.ok(!mailQuery(email,allowed).includes('SYNQ-DEMO'));
 assert.throws(()=>approvedSenders('@other.edu'));
});
test('mock Gmail: private direct mail never fetched, ordinary selected and campus list announcements imported and minimised',async()=>{
 const prev=globalThis.fetch,full=[];try{
 globalThis.fetch=async url=>{
 const u=new URL(url);if(u.pathname.endsWith('/labels'))return Response.json({labels:[{id:label,name:'Synq-Import',type:'user'}]});
 if(u.pathname.endsWith('/messages'))return Response.json({messages:['direct','selected','list','sensitive','confidential','external','changed'].map(id=>({id}))});
 const id=u.pathname.split('/').at(-1),isFull=u.searchParams.get('format')==='full';if(isFull)full.push(id);
 const h=headers(id==='confidential'?'Confidential exam results':undefined,{...(id==='list'?{'List-Id':'<events.iiitd.ac.in>'}:{}),...(id==='external'?{From:'student@other.edu'}:{})});
 const labelIds=['selected','sensitive','confidential','external','changed'].includes(id)&&!(isFull&&id==='changed')?[label]:[];
 const body='Event: Campus Coding Workshop\nEvent Date: 28 December 2026\nRegistration Deadline: 26 December 2026\nRegistration URL: https://example.edu/?token=synthetic'+(id==='sensitive'?'\nConfidential medical information.':'');
 return Response.json({id,labelIds,internalDate:'1796788800000',payload:{headers:h,mimeType:'text/plain',body:{data:Buffer.from(body).toString('base64url')}}});
 };
 const r=await collectRows('mock',email,allowed);assert.deepEqual(full.sort(),['changed','list','selected','sensitive']);assert.deepEqual(r.rows.map(x=>x.source_email_id).sort(),['list','selected']);assert.equal(r.testMode,false);assert.ok(r.rows.every(x=>x.registration_url===null&&x.details===null));
 }finally{globalThis.fetch=prev;}
});
