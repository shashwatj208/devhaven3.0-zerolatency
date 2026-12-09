import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicVenue,manualVenue,venueFor,recentItems} from '../lib/item-extras.js';
import {extract} from '../lib/extract.js';
import {manualItem} from '../lib/manual-items.js';
test('only bounded campus venue values are automatically extracted',()=>{
 for(const v of ['LHC 301','Room 12','Main Auditorium','Online'])assert.equal(publicVenue(v),v);
 for(const v of ['Private home, 123 Street','https://example.com/secret','LHC 301 call 9876543210','LHC 301\nconfidential'])assert.equal(publicVenue(v),null);
 const row=extract({id:'synthetic',subject:'Workshop',body:'Event: Coding Workshop\nEvent Date: 30 December 2026\nVenue: LHC 301\nTime: 2 PM',received_at:'2026-12-09T10:00:00Z'},'gmail');assert.equal(row.venue,'LHC 301');
});
test('flattened venue extraction and missing venue',()=>{
 const m={id:'s',subject:'Workshop',body:'Event: Coding Workshop Event Date: 30 December 2026 Venue: LHC 301 Time: 2 PM',received_at:'2026-12-09T10:00:00Z'};
 assert.equal(extract(m).venue,'LHC 301');assert.equal(extract({...m,body:'Event: Workshop Event Date: 30 December 2026'}).venue,null);
});
test('manual venue and override',()=>{
 const {row}=manualItem({title:'Test',category:'opportunity',date:'2026-12-30',venue:'  Studio 4  '},'manual:one');assert.equal(row.venue,'Studio 4');assert.equal(venueFor({...row,venue_override:'Online'}),'Online');assert.equal(venueFor({...row,venue_override:null}),'Studio 4');assert.throws(()=>manualVenue('x'.repeat(121)));
});
test('recent uses insertion time and excludes older and future records',()=>{
 const now=Date.parse('2026-12-09T12:00:00Z');const rows=[{source_id:'old',added_at:'2026-11-30T12:00:00Z'},{source_id:'first',received_at:'2026-12-03T12:00:00Z'},{source_id:'new',received_at:'2026-11-30T12:00:00Z',added_at:'2026-12-09T11:00:00Z'},{source_id:'future',added_at:'2026-12-10T12:00:00Z'}];assert.deepEqual(recentItems(rows,now).map(r=>r.source_id),['new','first']);
});
