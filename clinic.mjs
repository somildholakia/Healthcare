export const services = Object.freeze({primary:'Primary care',preventive:'Preventive care',physio:'Physiotherapy',navigation:'Visit navigation',orientation:'Video orientation'});
export const times = Object.freeze({mon:'Example Monday, 9:30 AM',tue:'Example Tuesday, 2:00 PM',wed:'Example Wednesday, 11:00 AM',thu:'Example Thursday, 4:15 PM',fri:'Example Friday, 10:15 AM'});
export const clinicians = [
 {id:'sana',name:'Dr. Sana Mehta',initials:'SM',title:'Primary care',bio:'An example profile for routine visits and long-term care coordination.',tone:'sage',services:['primary','preventive'],times:['mon','thu']},
 {id:'elena',name:'Dr. Elena Ruiz',initials:'ER',title:'Preventive care',bio:'An example profile for wellness visits and preventive care planning.',tone:'clay',services:['preventive'],times:['tue','wed']},
 {id:'dev',name:'Dev Shah, PT',initials:'DS',title:'Physiotherapy',bio:'An example profile for movement and rehabilitation appointments.',tone:'olive',services:['physio'],times:['wed','thu']},
 {id:'mira',name:'Mira Kulkarni, PT',initials:'MK',title:'Physiotherapy',bio:'A fictional profile showing how a clinic might link movement appointments to the places they are offered.',tone:'sage',services:['physio'],times:['fri']},
 {id:'aarav',name:'Aarav Desai',initials:'AD',title:'Visit navigation host',bio:'An example welcome-desk profile for finding a sample location, checking access features, and understanding the walkthrough.',tone:'olive',services:['navigation'],times:['tue','fri']},
 {id:'nila',name:'Nila Martins',initials:'NM',title:'Video orientation host',bio:'An example host profile for finding the video room and reviewing the on-device checklist. No call is placed.',tone:'clay',services:['orientation'],times:['tue','fri']}
];
export function getProviders(id) {
  return id === 'all' ? [...clinicians] : clinicians.filter((person) => person.services.includes(id));
}
export function buildPreview(service, provider, time) {
  const person = getProviders(service).find((clinician) => clinician.id === provider);
  if (!Object.hasOwn(services,service) || !person || !person.times.includes(time)) return null;
  return {service:services[service],provider:person.name,time:times[time]};
}
