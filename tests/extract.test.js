import {test} from 'node:test';import assert from 'node:assert/strict';
import {extract,dateOnly,classify} from '../lib/extract.js';import {samples,updateSample} from '../lib/samples.js';
test('separate dates',()=>{const x=extract(samples[0]);assert.equal(x.event_date,'2026-12-19');assert.equal(x.registration_deadline,'2026-12-15');assert.equal(x.category,'opportunity');});
test('stable update identity',()=>{assert.equal(extract(samples[0]).source_id,extract(updateSample).source_id);assert.equal(extract(updateSample).registration_deadline,'2026-12-17');});
test('academics and invalid dates',()=>{assert.equal(extract(samples[1]).category,'academic');assert.equal(dateOnly('2026-02-30'),null);assert.equal(dateOnly('tomorrow'),null);});
test('classifier',()=>{assert.equal(classify('hackathon registration team prize'),'opportunity');assert.equal(classify('mathematics quiz homework'),'academic');assert.equal(classify('hello'),'announcement');});
test('unsafe links ignored',()=>{assert.equal(extract({id:'x',subject:'x',body:'Registration URL: javascript:alert(1)',received_at:'2026-12-09'}).registration_url,null);});
