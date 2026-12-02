import test from 'node:test';
import assert from 'node:assert/strict';
import { getProviders, buildPreview } from '../clinic.mjs';
test('each service offers the intended clinicians',()=>{
 assert.equal(getProviders('all').length,6);
 assert.deepEqual(getProviders('preventive').map(p=>p.id),['sana','elena']);
 assert.deepEqual(getProviders('physio').map(p=>p.id),['dev','mira']);
 assert.deepEqual(getProviders('navigation').map(p=>p.id),['aarav']);
 assert.deepEqual(getProviders('orientation').map(p=>p.id),['nila']);
 assert.deepEqual(getProviders('invalid'),[]);
});
test('a valid preview uses a specific provider and allowed sample time',()=>{
 assert.deepEqual(buildPreview('physio','dev','wed'),{service:'Physiotherapy',provider:'Dev Shah, PT',time:'Example Wednesday, 11:00 AM'});
});
test('the preview rejects incompatible clinicians, times and services',()=>{
 assert.equal(buildPreview('physio','sana','mon'),null);
 assert.equal(buildPreview('physio','dev','mon'),null);
 assert.equal(buildPreview('all','dev','wed'),null);
 assert.equal(buildPreview('__proto__','dev','wed'),null);
});
