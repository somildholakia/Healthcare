import { clinicians, services, times, getProviders, buildPreview } from './clinic.mjs';
import { roster, locations, serviceDetails, guide, checklists, filterProviders, filterLocations, bookingLocations, appointmentDate, dateLabel, calendarFile, serviceProviderCount, scheduleDays, slotTime } from './planner.mjs';

const one = selector => document.querySelector(selector);
const team = one('#team-cards');
const filters = one('#filters');
const dialog = one('#booking');
const form = one('#booking-form');
const result = one('#booking-result');
const review = one('#booking-review');
const steps = {form:'Step 1 of 3 · Choose a visit',review:'Step 2 of 3 · Review choices',result:'Step 3 of 3 · Demo complete'};
const service = one('#service');
const provider = one('#provider');
const slot = one('#slot');
const venue = one('#booking-location');
const week = one('#booking-week');
const query = one('#clinician-query');
const language = one('#clinician-language');
const format = one('#clinician-format');
const compare = new Set();
const readyChecks={onsite:new Set(),video:new Set()};
const canDialog = typeof dialog.showModal === 'function';
let activeFilter='all';
let trigger;
let currentPreview;
let calendarAnchor=new Date();
const boardAnchor=new Date();
let boardWeek=0;
let visitPass=null;
let changingPass=false;
let askingToClear=false;

const addOption = (select, val, label) => select.add(new Option(label, val));
const element = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
function control(text,cls='text-link'){
  const button=element('button',text,cls);button.type='button';return button;
}
function configureBooking(button,selectedService,selectedProvider,selectedVenue){
  button.dataset.book='';button.disabled=!canDialog;
  if(selectedService)button.dataset.service=selectedService;
  if(selectedProvider)button.dataset.provider=selectedProvider;
  if(selectedVenue)button.dataset.location=selectedVenue;
  return button;
}
function download(text,type,name){
  const url=URL.createObjectURL(new Blob([text],{type}));
  const a=document.createElement('a');
  a.download=name;a.href=url;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function showPane(pane) {
  for (const [id,node] of Object.entries({form,review,result})) node.hidden=id!==pane;
  one('#booking-step').textContent=steps[pane];
}
function makeTags(values){
  const tags=element('ul','', 'mini-tags');
  for(const value of values)tags.append(element('li',value));
  return tags;
}
function renderTeam() {
  const visible=filterProviders(activeFilter,query.value,language.value,format.value);
  team.replaceChildren(...visible.map(person=>{
    const data=roster[person.id];
    const card=element('article','','profile-card');
    const avatar=element('span',person.initials,'avatar');
    avatar.setAttribute('aria-hidden','true');avatar.dataset.tone=person.tone;
    const head=element('div','','profile-head');const title=element('div');
    title.append(element('h3',person.name),element('p',person.title,'role'));
    head.append(avatar,title);
    const details=element('details','','profile-detail');
    details.append(element('summary','View sample profile'),element('p',data.detail),makeTags(data.locations.map(id=>locations[id].name)));
    const actions=element('div','','profile-actions');
    const booking=configureBooking(control('Try booking'),activeFilter==='all'?person.services[0]:activeFilter,person.id,format.value==='video'?'video':undefined);
    booking.setAttribute('aria-label','Try booking with '+person.name);
    const toggle=control('Compare','compare-toggle');
    toggle.dataset.compare=person.id;toggle.setAttribute('aria-label','Compare '+person.name);
    actions.append(booking,toggle);
    card.append(head,element('p',person.bio),makeTags([...data.languages,data.format]),details,actions);
    return card;
  }));
  if(!visible.length){
    const empty=element('p','No sample team members match those filters. Change a filter or clear all filters.','empty-state');
    team.append(empty);
  }
  one('#filter-status').textContent=visible.length+(visible.length===1?' sample team member shown':' sample team members shown');
  one('#clear-filters').hidden=!query.value&&activeFilter==='all'&&!language.value&&!format.value;
  updateCompareControls();
}
function updateCompareControls(){
  for(const button of team.querySelectorAll('[data-compare]')){
    const selected=compare.has(button.dataset.compare);
    button.setAttribute('aria-pressed',String(selected));
    button.textContent=selected?'Selected':'Compare';
    button.disabled=!selected&&compare.size>=2;
  }
}
function renderCompare(){
  const panel=one('#compare-panel');
  panel.hidden=!compare.size;
  one('#compare-status').textContent=compare.size===1?'Choose one more team member to compare, or remove this selection.':'Two team members selected. Remove one to compare another.';
  one('#compare-cards').replaceChildren(...[...compare].map(id=>{
    const person=clinicians.find(entry=>entry.id===id);
    const data=roster[id];
    const card=element('article','','compare-card');
    card.append(element('h4',person.name),element('p',data.format),element('p',data.languages.join(' · ')),element('p',data.locations.map(key=>locations[key].name).join(' · ')));
    const remove=control('Remove '+person.name);
    remove.dataset.removeCompare=id;
    card.append(remove);
    return card;
  }));
  updateCompareControls();
}
function resetFilters(){
  activeFilter='all';query.value='';language.value='';format.value='';
  for(const button of filters.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.filter==='all'));
  renderTeam();
}
function renderLocations(){
  const matches=filterLocations(one('#location-filter').value);
  one('#location-count').textContent=matches.length+(matches.length===1?' setting shown':' settings shown');
  one('#location-cards').replaceChildren(...matches.map(([id,item])=>{
    const card=element('article','','location-card');
    const person=clinicians.find(entry=>roster[entry.id].locations.includes(id));
    const featureNames={'step-free':'Step-free','quiet':'Quiet waiting','parking':'Parking example','companion':'Companion seating','remote':'Remote'};
    const index=element('p',id==='video'?'REMOTE FORMAT':'FICTIONAL CLINIC','location-kind');
    card.append(index,element('h3',item.name),element('p',item.detail),makeTags(item.features.map(key=>featureNames[key])),element('p',item.access,'location-access'),element('p',item.hours,'fine'),configureBooking(control('See sample appointments'),person.services[0],person.id,id));
    if(id==='courtyard'){
      const map=element('a','Explore the sample floor model','text-link floor-link');
      map.href='#wayfinding';card.append(map);
    }
    return card;
  }));
}
function updateGuide(){
  const selection=guide[one('#visit-guide').value];
  one('#guide-title').textContent=selection.title;one('#guide-text').textContent=selection.text;
  const person=clinicians.find(entry=>entry.services.includes(selection.service)&&roster[entry.id].locations.includes(selection.location));
  configureBooking(one('#guide-book'),selection.service,person.id,selection.location);
  if(one('#checklist-mode').value!==selection.checklist){
    one('#checklist-mode').value=selection.checklist;renderChecklist();
  }
}
function updateChecklistStatus(){
  const boxes=[...one('#checklist-items').querySelectorAll('input')];
  const checked=boxes.filter(box=>box.checked).length;
  one('#checklist-status').textContent=`${checked} of ${boxes.length} marked ready`;
}
function renderChecklist(){
  const mode=one('#checklist-mode').value;
  one('#checklist-items').replaceChildren(...checklists[mode].map((text,index)=>{
    const label=element('label','','check-item');const input=element('input');
    input.type='checkbox';input.dataset.index=String(index);input.checked=readyChecks[mode].has(index);label.append(input,element('span',text));return label;
  }));
  updateChecklistStatus();
}
function updateFAQ(){
  const term=one('#faq-search').value.trim().toLowerCase();
  const all=[...one('#faq').querySelectorAll('details')];
  for(const entry of all)entry.hidden=!!term&&!(entry.textContent+' '+entry.dataset.terms).toLowerCase().includes(term);
  const count=all.filter(entry=>!entry.hidden).length;
  one('#faq-status').hidden=!term;
  one('#faq-status').textContent=count?(count===1?'1 matching question':count+' matching questions'):'No matching questions. Try “booking” or clear your search.';
}
function updateDate(){
  const date=appointmentDate(slot.value,Number(week.value),calendarAnchor);
  one('#slot-date').textContent=date?dateLabel(date)+' · all sample times shown in UTC':'Choose a team member to see sample times';
}
function refreshTimes(picked) {
  slot.replaceChildren();
  for (const id of clinicians.find(person=>person.id===provider.value)?.times??[])addOption(slot,id,times[id]);
  if(picked&&[...slot.options].some(o=>o.value===picked))slot.value=picked;
  updateDate();
}
function refreshVenue(preferred) {
  venue.replaceChildren();
  for(const [id,item] of bookingLocations(provider.value))addOption(venue,id,item.name);
  if(preferred&&[...venue.options].some(o=>o.value===preferred))venue.value=preferred;
}
function refreshProviders(picked,preferredVenue) {
  provider.replaceChildren();
  for(const person of getProviders(service.value))addOption(provider,person.id,person.name);
  if(picked&&[...provider.options].some(o=>o.value===picked))provider.value=picked;
  else if(preferredVenue){
    const match=getProviders(service.value).find(person=>roster[person.id].locations.includes(preferredVenue));
    if(match)provider.value=match.id;
  }
  refreshVenue(preferredVenue);refreshTimes();
}
function renderBoard(){
  const selected=one('#board-venue').value;
  const days=scheduleDays(boardWeek,selected,boardAnchor);
  const labels=days.map(day=>dateLabel(day.date));
  one('#board-range').textContent=`Sample week ${boardWeek+1} · ${labels[0]} to ${labels.at(-1)}`;
  one('#board-prev').disabled=boardWeek===0;
  one('#board-next').disabled=boardWeek===2;
  one('#board-grid').replaceChildren(...days.map(day=>{
    const card=element('article','','board-day');
    card.append(element('h3',dateLabel(day.date)));
    if(!day.entries.length)card.append(element('p','No sample times here.','board-empty'));
    for(const entry of day.entries){
      const button=configureBooking(control('','board-slot'),entry.service,entry.provider,entry.venue);
      button.append(element('strong',slotTime(entry.date)),element('span',entry.name),element('small',entry.setting));
      button.dataset.week=String(boardWeek);button.dataset.slot=entry.slot;
      button.dataset.anchor=boardAnchor.toISOString();
      card.append(button);
    }
    return card;
  }));
}
function renderPass(){
  const selected=!!visitPass;
  one('#visit-pass-summary').textContent=selected
    ?`${dateLabel(visitPass.date)} · ${slotTime(visitPass.date)} UTC · ${visitPass.location}`
    :'No sample visit selected yet. Complete a walkthrough to see how a visit pass works.';
  one('#pass-empty-book').hidden=selected;
  one('#pass-change').hidden=!selected||askingToClear;
  one('#pass-cancel').hidden=!selected||askingToClear;
  one('#pass-cancel-confirm').hidden=!askingToClear;
  one('#pass-cancel-back').hidden=!askingToClear;
}
function startBooking(button,previous=null) {
  if(!canDialog||dialog.open)return;
  trigger=button;changingPass=!!previous;
  currentPreview=null;
  calendarAnchor=previous?.anchor??(button.dataset.anchor?new Date(button.dataset.anchor):new Date());
  week.value=String(previous?.week??button.dataset.week??0);
  showPane('form');
  service.value=previous?.serviceId??button.dataset.service??Object.keys(services)[0];
  refreshProviders(previous?.providerId??button.dataset.provider,previous?.venueId??button.dataset.location);
  refreshTimes(previous?.slotId??button.dataset.slot);
  dialog.showModal();one('#booking-title').focus();
}
for(const [id,title] of Object.entries(services))addOption(service,id,title);
for(const details of document.querySelectorAll('[data-service-detail]')){
  const id=details.dataset.serviceDetail;
  const data=serviceDetails[id];
  const count=serviceProviderCount(id);
  details.querySelector('div').append(element('p',data.detail),makeTags([data.duration,`${count} sample team member${count===1?'':'s'}`]),element('p',data.visits,'fine'));
}
for(const node of document.querySelectorAll('.js-only'))node.hidden=false;
for(const button of document.querySelectorAll('button[data-book]'))button.disabled=!canDialog;
renderTeam();renderLocations();renderChecklist();updateGuide();
for(const [id,item] of Object.entries(locations))addOption(one('#board-venue'),id,item.name);
renderBoard();renderPass();
one('#board-prev').addEventListener('click',()=>{if(boardWeek>0){boardWeek--;renderBoard();if(boardWeek===0)one('#board-next').focus()}});
one('#board-next').addEventListener('click',()=>{if(boardWeek<2){boardWeek++;renderBoard();if(boardWeek===2)one('#board-prev').focus()}});
one('#board-venue').addEventListener('change',renderBoard);
one('#pass-change').addEventListener('click',event=>{if(visitPass)startBooking(event.currentTarget,visitPass)});
one('#pass-cancel').addEventListener('click',()=>{
 askingToClear=true;renderPass();
 one('#visit-pass-status').textContent='Clear this example from the page? No real appointment exists.';
 one('#pass-cancel-confirm').focus();
});
one('#pass-cancel-back').addEventListener('click',()=>{
 askingToClear=false;renderPass();
 one('#visit-pass-status').textContent='Sample visit kept.';
 one('#pass-cancel').focus();
});
one('#pass-cancel-confirm').addEventListener('click',()=>{
 askingToClear=false;visitPass=null;renderPass();
 one('#visit-pass-status').textContent='Sample visit cleared. Nothing was sent.';
 one('#pass-empty-book').focus();
});
let focusVisitPass=false;
one('#view-pass').addEventListener('click',()=>{
 focusVisitPass=true;dialog.close();one('#visit-pass-title').focus();
});
filters.addEventListener('click',event=>{
  const button=event.target.closest('button[data-filter]');
  if(!button)return;
  activeFilter=button.dataset.filter;
  for(const item of filters.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item===button));
  renderTeam();
});
for(const input of [query,language,format])input.addEventListener(input===query?'input':'change',renderTeam);
one('#clear-filters').addEventListener('click',()=>{resetFilters();query.focus()});
team.addEventListener('click',event=>{
  const button=event.target.closest('[data-compare]');
  if(!button)return;
  const id=button.dataset.compare;
  if(compare.has(id))compare.delete(id);
  else if(compare.size<2)compare.add(id);
  renderCompare();
});
one('#compare-cards').addEventListener('click',event=>{
  const button=event.target.closest('[data-remove-compare]');
  if(!button)return;
  const id=button.dataset.removeCompare;compare.delete(id);renderCompare();
  const toggle=[...team.querySelectorAll('[data-compare]')].find(node=>node.dataset.compare===id);
  (toggle??query).focus();
});
one('#clear-compare').addEventListener('click',()=>{compare.clear();renderCompare();query.focus()});
one('#location-filter').addEventListener('change',renderLocations);
one('#visit-guide').addEventListener('change',updateGuide);
one('#checklist-mode').addEventListener('change',renderChecklist);
one('#checklist-items').addEventListener('change',event=>{
  const mode=one('#checklist-mode').value;
  const input=event.target;
  const index=Number(input.dataset.index);
  if(input.checked)readyChecks[mode].add(index);else readyChecks[mode].delete(index);
  updateChecklistStatus();
});
one('#checklist-download').addEventListener('click',()=>{
  const items=[...one('#checklist-items').querySelectorAll('label')];
  download('Meridian fictional visit checklist\nNo real appointments or care instructions.\n\n'+items.map(label=>`${label.querySelector('input').checked?'[x]':'[ ]'} ${label.innerText.trim()}`).join('\n')+'\n','text/plain;charset=utf-8','meridian-demo-checklist.txt');
});
one('#faq-search').addEventListener('input',updateFAQ);
document.addEventListener('click',event=>{
  const button=event.target.closest('button[data-book]');
  if(button)startBooking(button);
});
service.addEventListener('change',()=>refreshProviders(undefined,venue.value));
provider.addEventListener('change',()=>{refreshVenue(venue.value);refreshTimes(slot.value)});
week.addEventListener('change',updateDate);
slot.addEventListener('change',updateDate);
form.addEventListener('submit',event=>{
  event.preventDefault();
  const preview=buildPreview(service.value,provider.value,slot.value);
  const date=appointmentDate(slot.value,Number(week.value),calendarAnchor);
  if(!preview||!date||!roster[provider.value]?.locations.includes(venue.value))return;
  currentPreview={...preview,date,location:locations[venue.value].name,serviceId:service.value,providerId:provider.value,venueId:venue.value,slotId:slot.value,week:Number(week.value),anchor:calendarAnchor};
  for(const key of ['service','provider','time','location'])one(`#review-${key}`).textContent=currentPreview[key];
  one('#review-date').textContent=dateLabel(date)+' (UTC)';
  showPane('review');one('#booking-review h3').focus();
});
one('#confirm-preview').addEventListener('click',()=>{
  if(!currentPreview)return;
  const {service,provider,time,location}=currentPreview;
  visitPass=currentPreview;askingToClear=false;renderPass();
  one('#visit-pass-status').textContent=changingPass?'Sample visit updated. Nothing was sent.':'Sample visit pass ready. Nothing was sent.';
  changingPass=false;
  one('#booking-summary').textContent=`${service} with ${provider} · ${time}. ${location}.`;
  showPane('result');one('#booking-result h3').focus();
});
one('#calendar-download').addEventListener('click',()=>{
  if(currentPreview)download(calendarFile(currentPreview.date,new Date(),serviceDetails[currentPreview.serviceId].minutes),'text/calendar;charset=utf-8','meridian-sample-visit.ics');
});
one('#edit-preview').addEventListener('click',()=>{showPane('form');service.focus()});
one('#reset-book').addEventListener('click',()=>{
  currentPreview=null;week.value='0';service.value=Object.keys(services)[0];
  refreshProviders();showPane('form');service.focus();
});
one('.close').addEventListener('click',()=>dialog.close());
one('#done').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{
  if(focusVisitPass){focusVisitPass=false}
  else trigger?.focus();
});
