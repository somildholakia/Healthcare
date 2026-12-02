export const services = Object.freeze({primary:'Primary care',preventive:'Preventive care',physio:'Physiotherapy'});
export const times = Object.freeze({mon:'Example Monday, 9:30 AM',tue:'Example Tuesday, 2:00 PM',wed:'Example Wednesday, 11:00 AM',thu:'Example Thursday, 4:15 PM'});
export const clinicians = [
 {id:'sana',name:'Dr. Sana Mehta',initials:'SM',title:'Primary care',bio:'An example profile for routine visits and long-term care coordination.',tone:'sage',services:['primary','preventive'],times:['mon','thu']},
 {id:'elena',name:'Dr. Elena Ruiz',initials:'ER',title:'Preventive care',bio:'An example profile for wellness visits and preventive care planning.',tone:'clay',services:['preventive'],times:['tue','wed']},
 {id:'dev',name:'Dev Shah, PT',initials:'DS',title:'Physiotherapy',bio:'An example profile for movement and rehabilitation appointments.',tone:'olive',services:['physio'],times:['wed','thu']}
];
export function getProviders(id) {
  return id === 'all' ? [...clinicians] : clinicians.filter((person) => person.services.includes(id));
}
export function buildPreview(service, provider, time) {
  const person = getProviders(service).find((clinician) => clinician.id === provider);
  if (!Object.hasOwn(services,service) || !person || !person.times.includes(time)) return null;
  return {service:services[service],provider:person.name,time:times[time]};
}
