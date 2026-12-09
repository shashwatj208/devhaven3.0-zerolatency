'use client';
// Integration placeholder. Person B owns the final implementation after the initial main commit.
import {useState} from 'react';
import {fixture,fixtureUpdate} from '../lib/frontend-fixture';
export default function ImportPanel({onImport,disabled=false}) {
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function run(rows){setBusy(true);setMessage('');try{await onImport(rows);setMessage(`Loaded ${rows.length} synthetic record(s).`);}catch(e){setMessage(e.message||'Import failed.');}finally{setBusy(false);}}
 return <section className="panel import-panel"><div className="import-head"><div><h2>Import campus mail</h2><p>Frontend test mode. Person B will connect the real Gmail importer.</p></div></div><div className="actions"><button className="primary" disabled={busy||disabled} onClick={()=>run(fixture)}>Load sample emails</button><button disabled={busy||disabled} onClick={()=>run([fixtureUpdate])}>Simulate deadline update</button><button disabled>Gmail integration pending</button></div><p className="import-status" role="status">{busy?'Processing…':message||'Ready for frontend testing.'}</p></section>;
}
