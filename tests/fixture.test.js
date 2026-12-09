import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,fixtureUpdate} from '../lib/frontend-fixture.js';
test('frontend fixture contains separate academic and event records',()=>{
 assert.equal(fixture.length,4);
 assert.equal(fixture.filter(r=>r.category==='opportunity').length,2);
 assert.equal(fixture.filter(r=>r.category==='academic').length,2);
 assert.equal(fixture[0].event_date,'2026-12-19');
 assert.equal(fixture[0].registration_deadline,'2026-12-15');
});
test('fixture update keeps same record identity and changes deadline',()=>{
 assert.equal(fixture[0].source_id,fixtureUpdate.source_id);
 assert.equal(fixtureUpdate.registration_deadline,'2026-12-17');
 assert.ok(fixtureUpdate.received_at>fixture[0].received_at);
});
