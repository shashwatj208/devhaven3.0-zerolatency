import {test} from 'node:test';
import assert from 'node:assert/strict';
import {metadataAllowed,minimise} from '../lib/mail-policy.js';
import {collectRows} from '../lib/mail-server.js';
const email='student@example.edu',allowed=['events@example.edu'];
const headers=(subject='Workshop registration',extra={})=>Object.entries({From:'events@example.edu',Subject:subject,'List-Id':'<events.example.edu>',...extra}).map(([name,value])=>({name,value}));
test('private subjects, replies, direct messages and explicit private headers rejected before body fetch',()=>{
 assert.equal(metadataAllowed(headers(),email,allowed),true);
 for(const h of [headers('Confidential exam results'),headers('Re: Workshop registration'),headers('Workshop registration',{'List-Id':''}),headers('Workshop registration',{'In-Reply-To':'<reply@example.edu>'}),headers('Workshop registration',{Sensitivity:'Private'}),headers('Lunch'),headers('Workshop registration',{From:'student2@example.edu'})])assert.equal(metadataAllowed(h,email,allowed),false);
});
test('minimisation drops unneeded extracted strings and URLs',()=>{const row={title:'Workshop',registration_text:'private string',due_text:'private string',details:'private string',registration_url:'https://example.edu/?token=secret'};assert.deepEqual(minimise(row,false),{title:'Workshop',registration_text:null,due_text:null,details:null,registration_url:null});assert.equal(minimise({...row,title:'Contact student@example.edu'},false),null);});
test('integration: rejected headers never fetch body; sensitive and attachment messages never return rows',async()=>{
 const prev=globalThis.fetch,full=[];try{globalThis.fetch=async url=>{const u=new URL(url);if(u.pathname.endsWith('/messages'))return Response.json({messages:['public','direct','confidential','hidden','attachment'].map(id=>({id}))});const id=u.pathname.split('/').at(-1);const isFull=u.searchParams.get('format')==='full';if(isFull)full.push(id);const h=id==='direct'?headers('Workshop registration',{'List-Id':''}):id==='confidential'?headers('Confidential exam results'):headers();const body='Event: Workshop\nEvent Date: 20 December 2026\nRegistration Deadline: 18 December 2026'+(id==='hidden'?'\nDo not forward. Medical information.':'');const payload={headers:h,mimeType:'text/plain',body:{data:Buffer.from(body).toString('base64url')},...(id==='attachment'?{filename:'notice.pdf'}:{})};return Response.json({id,internalDate:'1796788800000',payload});};const result=await collectRows('mock',email,allowed);assert.deepEqual(full.sort(),['attachment','hidden','public']);assert.equal(result.rows.length,1);assert.equal(result.rows[0].source_email_id,'public');assert.equal(result.rows[0].event_date,'2026-12-20');}finally{globalThis.fetch=prev;}
});
