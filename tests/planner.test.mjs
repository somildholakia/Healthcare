import test from 'node:test';
import assert from 'node:assert/strict';
import {appointmentDate,bookingLocations,calendarFile,checklists,dateLabel,filterLocations,filterProviders,guide,nextMonday,serviceProviderCount,scheduleDays,slotTime} from '../planner.mjs';
import {clinicians} from '../clinic.mjs';
test('provider filters are combined and normalize text input',()=>{
 assert.deepEqual(filterProviders('all','  eLEna  ','Spanish','video').map(p=>p.id),['elena']);
 assert.deepEqual(filterProviders('physio','','Spanish','video'),[]);
 assert.equal(filterProviders('all','','Hindi','in-person').length,2);
 assert.equal(serviceProviderCount('preventive'),2);
});
test('the guide and studio filter surface compatible example settings',()=>{
 assert.deepEqual(filterLocations('parking').map(([id])=>id),['garden']);
 assert.deepEqual(filterLocations('step-free').map(([id])=>id),['courtyard','garden','birch']);
 assert.deepEqual(filterLocations('companion').map(([id])=>id),['birch']);
 assert.deepEqual(bookingLocations('dev').map(([id])=>id),['courtyard','garden']);
 for(const selection of Object.values(guide)){
   assert.ok(clinicians.some(c=>c.services.includes(selection.service)&&bookingLocations(c.id).some(([id])=>id===selection.location)));
   assert.equal(checklists[selection.checklist].length,3);
 }
});
test('sample week navigation is deterministic through month and year boundaries',()=>{
 const now=new Date('2026-12-31T17:30:00Z');
 assert.equal(nextMonday(now).toISOString(),'2027-01-04T00:00:00.000Z');
 assert.equal(appointmentDate('wed',1,now).toISOString(),'2027-01-13T11:00:00.000Z');
 assert.match(dateLabel(appointmentDate('wed',1,now)),/Jan 13, 2027/);
 assert.equal(appointmentDate('mon',3,now),null);
 assert.equal(appointmentDate('monday',0,now),null);
 assert.equal(nextMonday(new Date('2027-01-04T00:00:00Z')).toISOString(),'2027-01-11T00:00:00.000Z');
});
test('calendar files have CRLF, exact UTC start/end, and no service or clinician data',()=>{
 const now=new Date('2026-12-31T17:30:00Z');
 const event=calendarFile(appointmentDate('wed',1,now),now);
 assert.match(event,/DTSTAMP:20261231T173000Z\r\nDTSTART:20270113T110000Z\r\nDTEND:20270113T113000Z/);
 assert.match(event,/^BEGIN:VCALENDAR\r\n/);
 assert.match(event,/END:VCALENDAR\r\n$/);
 assert.match(event,/not an appointment/);
 assert.doesNotMatch(event,/Sana|Elena|Physiotherapy|North Courtyard/i);
});

test('schedule identifies filtered venue, matching clinician and UTC time',()=>{
 const now=new Date('2026-12-31T00:00:00Z');
 const video=scheduleDays(1,'video',now);
 assert.equal(video.length,5);
 assert.ok(video.flatMap(day=>day.entries).every(entry=>entry.venue==='video'&&entry.provider!=='dev'));
 assert.equal(video[0].date.toISOString(),'2027-01-11T09:30:00.000Z');
 assert.equal(slotTime(video[0].date),'9:30 AM');
 assert.deepEqual(scheduleDays(3,'video',now),[]);
 assert.equal(scheduleDays(0,'not-a-location',now).flatMap(day=>day.entries).length,0);
});

test('expanded fictional Friday schedule and short orientation duration remain coherent',()=>{
 const now=new Date('2026-12-31T00:00:00Z');
 const week=scheduleDays(0,'video',now);
 const friday=week.at(-1);
 assert.equal(friday.slot,'fri');
 assert.deepEqual(friday.entries.map(entry=>entry.provider),['nila']);
 assert.match(calendarFile(friday.date,now,15),/DTSTART:20270108T101500Z\r\nDTEND:20270108T103000Z/);
});
