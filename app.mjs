import { clinicians, services, times, getProviders, buildPreview } from './clinic.mjs';
const one = (selector) => document.querySelector(selector);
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
let trigger;
let currentPreview;
function showPane(pane) {
  for (const [id, node] of Object.entries({form,review,result})) node.hidden=id !== pane;
  one('#booking-step').textContent=steps[pane];
}
const addOption = (select, val, label) => select.add(new Option(label, val));
const element = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
function renderTeam(filter) {
  const visible = getProviders(filter);
  team.replaceChildren(...visible.map((person) => {
    const card = element('article');
    const avatar = element('span',person.initials,'avatar');
    avatar.setAttribute('aria-hidden','true');
    avatar.dataset.tone = person.tone;
    const button = element('button','Try booking','text-link');
    button.type = 'button';
    button.disabled = typeof dialog.showModal !== 'function';
    button.dataset.book = '';
    button.dataset.provider = person.id;
    button.dataset.service = filter === 'all' ? person.services[0] : filter;
    button.setAttribute('aria-label', 'Try booking with ' + person.name);
    card.append(avatar,element('h3',person.name),element('p',person.title,'role'),element('p',person.bio),button);
    return card;
  }));
  one('#filter-status').textContent = visible.length + (visible.length === 1 ? ' sample clinician shown' : ' sample clinicians shown');
}
function refreshTimes(picked) {
  slot.replaceChildren();
  for (const id of clinicians.find((person) => person.id === provider.value)?.times ?? []) addOption(slot,id,times[id]);
  if (picked && [...slot.options].some(o=>o.value===picked)) slot.value=picked;
}
function refreshProviders(picked) {
  provider.replaceChildren();
  for (const person of getProviders(service.value)) addOption(provider,person.id,person.name);
  if(picked && [...provider.options].some(o=>o.value===picked)) provider.value=picked;
  refreshTimes();
}
function startBooking(button) {
  trigger = button;
  currentPreview = null;
  showPane('form');
  service.value = button.dataset.service ?? Object.keys(services)[0];
  refreshProviders(button.dataset.provider);
  dialog.showModal();
  one('#booking-title').focus();
}
for (const [id, title] of Object.entries(services)) addOption(service,id,title);
renderTeam('all');
if (typeof dialog.showModal === 'function') for (const button of document.querySelectorAll('button[data-book]')) button.disabled=false;
filters.addEventListener('click', (event) => {
 const button = event.target.closest('button[data-filter]');
 if(!button) return;
 for(const item of filters.querySelectorAll('button')) item.setAttribute('aria-pressed',String(item===button));
 renderTeam(button.dataset.filter);
});
document.addEventListener('click',(event)=>{
  const button = event.target.closest('button[data-book]');
  if (button) startBooking(button);
});
service.addEventListener('change',()=>refreshProviders());
provider.addEventListener('change',()=>refreshTimes());
form.addEventListener('submit',(event)=>{
  event.preventDefault();
  currentPreview = buildPreview(service.value,provider.value,slot.value);
  if (!currentPreview) return;
  for (const key of ['service','provider','time']) one(`#review-${key}`).textContent = currentPreview[key];
  showPane('review');
  one('#booking-review h3').focus();
});
one('#confirm-preview').addEventListener('click',()=>{
  if (!currentPreview) return;
  const {service,provider,time}=currentPreview;
  one('#booking-summary').textContent = `${service} with ${provider} · ${time}.`;
  showPane('result');
  one('#booking-result h3').focus();
});
one('#edit-preview').addEventListener('click',()=>{
  showPane('form');
  service.focus();
});
one('#reset-book').addEventListener('click',()=>{
  startOver();
  service.focus();
});
function startOver() {
  currentPreview=null;
  service.value = Object.keys(services)[0];
  refreshProviders();
  showPane('form');
}
one('.close').addEventListener('click',()=>dialog.close());
one('#done').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>trigger?.focus());
