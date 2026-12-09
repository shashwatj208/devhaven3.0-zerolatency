import {test} from 'node:test';
import assert from 'node:assert/strict';
import {manualItem,withoutDeleted,removeLocalItem} from '../lib/manual-items.js';
const now=new Date('2026-12-09T10:00:00Z');
const input={title:'  Robotics Workshop  ',date:'2026-12-30',category:'opportunity',status:'registered'};
test('manual opportunity uses event date and requested status',()=>{
 const {row,preference}=manualItem(input,'manual:one',now);
 assert.equal(row.title,'Robotics Workshop');assert.equal(row.source,'manual');assert.equal(row.event_date,'2026-12-30');assert.equal(row.due_date,null);assert.equal(preference.status,'registered');assert.equal(row.received_at,now.toISOString());
});
test('manual academic task uses due date',()=>{
 const {row,preference}=manualItem({...input,category:'academic',status:'completed'},'manual:two',now);
 assert.equal(row.event_date,null);assert.equal(row.due_date,'2026-12-30');assert.equal(preference.status,'completed');
});
test('rejects invalid title, date, category, status and id',()=>{
 for(const invalid of [{title:' '},{title:'a'.repeat(181)},{date:'2026-02-30'},{date:'0000-01-01'},{category:'announcement'},{status:'unknown'}])assert.throws(()=>manualItem({...input,...invalid},'manual:one',now));
 assert.throws(()=>manualItem(input,'gmail:one',now));
});
test('local delete removes record and preference but retains suppression ID',()=>{
 const state={items:[{source_id:'gmail:1'},{source_id:'gmail:2'}],preferences:[{source_id:'gmail:1',status:'new'}]};
 const removed=removeLocalItem(state,'gmail:1');assert.deepEqual(removed.items,[{source_id:'gmail:2'}]);assert.deepEqual(removed.preferences,[]);assert.deepEqual(removed.deleted,['gmail:1']);
 assert.deepEqual(withoutDeleted(state.items,removed.deleted),[{source_id:'gmail:2'}]);
});
test('repeated delete is idempotent and preserves other tombstones',()=>{
 const state={items:[],preferences:[],deleted:['gmail:1']};assert.deepEqual(removeLocalItem(removeLocalItem(state,'gmail:2'),'gmail:2').deleted,['gmail:1','gmail:2']);
});
