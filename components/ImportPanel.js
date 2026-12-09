'use client';
import {useState} from 'react';
import Script from 'next/script';
import {authorize,fetchDemoMail} from '../lib/gmail';
import {extract} from '../lib/extract';
import {samples,updateSample} from '../lib/samples';
export default function ImportPanel({onImport,disabled=false}){
 const [busy,setBusy]=useState(false),[msg,setMsg]=useState(''),[ready,setReady]=useState(false);
 async function run(mode){
  setBusy(true);setMsg('');
  try{
   let rows;
   if(mode==='gmail'){
    const token=await authorize();
    rows=(await fetchDemoMail(token)).map(m=>extract(m,'gmail'));
   }else rows=(mode==='update'?[updateSample]:samples).map(m=>extract(m));
   await onImport(rows);
   setMsg(rows.length?`Processed ${rows.length} message(s).`:'No SYNQ-DEMO messages found.');
  }catch(e){setMsg(e.message||'Import failed.');}finally{setBusy(false);}
 }
 return <section className="panel import-panel"><Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={()=>setReady(true)}/>
  <div className="import-head"><div className="import-symbol"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></div><div><h2>Import campus mail</h2><p>Use invented emails labelled SYNQ-DEMO. Raw messages and tokens are not saved.</p></div></div>
  <div className="actions"><button className="primary" disabled={busy||disabled} onClick={()=>run('sample')}>Load sample emails</button><button disabled={busy||disabled} onClick={()=>run('update')}>Simulate deadline update</button><button disabled={busy||disabled||!ready||!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID} onClick={()=>run('gmail')}>Connect Gmail & sync</button></div>
  <p className="import-status" role="status">{busy?'Processing...':msg||(!ready?'Google script loading; samples still work.':'Ready.')}</p>
 </section>;
}
