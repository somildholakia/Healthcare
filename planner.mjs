import { clinicians, services } from './clinic.mjs';

export const locations = Object.freeze({
  courtyard: {name:'North Courtyard',detail:'The illustrated ground-floor studio from our homepage. In the example map, its quiet seating area is just beyond the entry desk.', hours:'Sample hours: Mon–Fri, 8:00–18:00',access:'Step-free entrance', features:['step-free','quiet'], formats:['in-person']},
  garden: {name:'Garden Wing',detail:'A fictional upper-level setting with a shared reception, accessible lift, and a pickup/drop-off example.',hours:'Sample hours: Tue–Fri, 9:00–17:00',access:'Accessible lift',features:['step-free','parking'],formats:['in-person']},
  birch: {name:'Birch Terrace',detail:'A fictional studio with a covered arrival area and seating for a companion near the front desk.',hours:'Sample hours: Tue–Fri, 9:00–16:30',access:'Level entry and companion seating',features:['step-free','quiet','companion'],formats:['in-person']},
  video: {name:'Video room',detail:'A sample remote appointment entry point. The site never requests access to a mic or camera, and no call starts.',hours:'Sample hours: weekdays',access:'No travel needed',features:['remote'],formats:['video']},
});
export const roster = Object.freeze({
  sana: {languages:['English','Hindi'],locations:['courtyard','video'],format:'In person and video', detail:'Example primary-care appointments at North Courtyard, with a remote-format walkthrough available.'},
  elena: {languages:['English','Spanish'],locations:['garden','video'],format:'In person and video', detail:'Example wellness visits at the Garden Wing, with an option to preview a video visit.'},
  dev: {languages:['English','Hindi'],locations:['courtyard','garden'],format:'In person',detail:'Example movement and rehabilitation visits at North Courtyard and Garden Wing.'},
  mira: {languages:['English','Marathi'],locations:['birch','courtyard'],format:'In person',detail:'Friday sample visits at Birch Terrace or North Courtyard. Compare headings and arrival notes before choosing a location.'},
  aarav: {languages:['English','Gujarati'],locations:['birch','courtyard'],format:'In person',detail:'A fictional welcome host for choosing an example venue, locating access information and reviewing options for a companion.'},
  nila: {languages:['English','Portuguese'],locations:['video'],format:'Video only',detail:'Tuesday and Friday examples in the video room. This is a demonstration of device readiness and navigation, not a video consultation.'},
});
export const serviceDetails = Object.freeze({
  primary: {minutes:30,duration:'30-minute sample',visits:'First visits, return visits',detail:'Explore how a general appointment could be listed in a clinic’s booking menu. No health questions are asked.'},
  preventive: {minutes:30,duration:'30-minute sample',visits:'First visits, return visits, video walkthrough',detail:'See how the website could present a routine wellness appointment and its available formats.'},
  physio: {minutes:30,duration:'30-minute sample',visits:'First visits, return visits',detail:'Preview how a movement and rehabilitation department could describe a visit, without giving exercise or treatment advice.'},
  navigation: {minutes:15,duration:'15-minute sample',visits:'Welcome desk, access walkthrough',detail:'Explore the fictional welcome desk and see how a visitor can compare entrance features, facilities, and where a companion could wait.'},
  orientation: {minutes:15,duration:'15-minute sample',visits:'Remote format only',detail:'Try the layout for a short virtual orientation. The sample room does not use your microphone or camera and does not connect you to anyone.'},
});
export const guide = Object.freeze({
  first:{title:'First-visit walkthrough',text:'Start with a sample primary-care appointment, then look over the arrival checklist.',service:'primary',location:'courtyard',checklist:'onsite'},
  returning:{title:'Return-visit walkthrough',text:'Start with a sample preventive visit, then review a different clinician or time.',service:'preventive',location:'garden',checklist:'onsite'},
  virtual:{title:'Video walkthrough',text:'Choose a sample video appointment, then check your device before the demo.',service:'primary',location:'video',checklist:'video'},
});
export const checklists = Object.freeze({
  onsite:['Review your sample branch and time','Check whether the example entrance is step-free','Leave time to find the fictional reception'],
  video:['Check your microphone and camera controls','Choose a quiet place for the walkthrough','Confirm the sample time shown in the demo'],
});
export const plannerWeekdays = Object.freeze({mon:0,tue:1,wed:2,thu:3,fri:4});
const plannerTimes = Object.freeze({mon:[9,30],tue:[14,0],wed:[11,0],thu:[16,15],fri:[10,15]});
const dayMS=86_400_000;
export function filterProviders(service,query,language,format){
  const term=query.trim().toLowerCase();
  return clinicians.filter(person=>{
    const data=roster[person.id];
    return (service==='all'||person.services.includes(service)) &&
      (!term||[person.name,person.title,...data.languages].join(' ').toLowerCase().includes(term)) &&
      (!language||data.languages.includes(language)) &&
      (!format||data.locations.some(id=>locations[id].formats.includes(format)));
  });
}
export function filterLocations(feature){
  return Object.entries(locations).filter(([,item])=>!feature||item.features.includes(feature));
}
export function bookingLocations(providerId){
  return (roster[providerId]?.locations??[]).map(id=>[id,locations[id]]);
}
export function nextMonday(now=new Date()){
  const midnight=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate());
  const days=((8-now.getUTCDay())%7)||7;
  return new Date(midnight+days*dayMS);
}
export function appointmentDate(slot,week,now=new Date()){
  if(!Object.hasOwn(plannerWeekdays,slot)||!Number.isInteger(week)||week<0||week>2)return null;
  const [hours,minutes]=plannerTimes[slot];
  return new Date(nextMonday(now).valueOf()+(week*7+plannerWeekdays[slot])*dayMS+(hours*60+minutes)*60_000);
}
export function dateLabel(date){
  return new Intl.DateTimeFormat('en',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric',year:'numeric'}).format(date);
}
const utc=date=>date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
export function calendarFile(date,now=new Date(),minutes=30){
  const end=new Date(date.valueOf()+minutes*60_000);
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Dyvona//Meridian Showcase//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',`UID:${utc(date)}-meridian-demo@dyvona.in`,`DTSTAMP:${utc(now)}`,`DTSTART:${utc(date)}`,`DTEND:${utc(end)}`,'SUMMARY:Meridian demo walkthrough (not an appointment)','DESCRIPTION:Example event only. Nothing was reserved.','TRANSP:TRANSPARENT','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
export function serviceProviderCount(service){
 return Object.hasOwn(services,service) ? clinicians.filter(p=>p.services.includes(service)).length : 0;
}

export function scheduleDays(week,venue='',now=new Date()){
  if(!Number.isInteger(week)||week<0||week>2)return [];
  const slots=Object.keys(plannerWeekdays);
  return slots.map(slot=>{
    const date=appointmentDate(slot,week,now);
    const entries=clinicians.filter(person=>person.times.includes(slot)).flatMap(person=>{
      const selectable=bookingLocations(person.id).filter(([id])=>!venue||id===venue);
      if(!selectable.length)return [];
      const chosen=selectable[0];
      return [{provider:person.id,name:person.name,service:person.services[0],venue:chosen[0],setting:chosen[1].name,date,slot}];
    });
    return {slot,date,entries};
  });
}

export function slotTime(date){
  return new Intl.DateTimeFormat('en',{timeZone:'UTC',hour:'numeric',minute:'2-digit',hour12:true}).format(date);
}
