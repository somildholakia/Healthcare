import { clinicians, services, times, getProviders, buildPreview } from './clinic.mjs';
const one = (selector) => document.querySelector(selector);
const team = one('#team-cards');
const filters = one('#filters');
const dialog = one('#booking');
const form = one('#booking-form');
const result = one('#booking-result');
const service = one('#service');
const provider = one('#provider');
const slot = one('#slot');
let trigger;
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
  form.hidden = false;
  result.hidden = true;
  service.value = button.dataset.service ?? Object.keys(services)[0];
  refreshProviders(button.dataset.provider);
  dialog.showModal();
  one('#booking-title').focus();
}
for (const [id, title] of Object.entries(services)) addOption(service,id,title);
renderTeam('all');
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
  const preview = buildPreview(service.value,provider.value,slot.value);
  if (!preview) return;
  one('#booking-summary').textContent = preview.service + ' with ' + preview.provider + ' · ' + preview.time + '.';
  form.hidden = true;
  result.hidden = false;
  one('#booking-result h3').focus();
});
one('#reset-book').addEventListener('click',()=>{
  result.hidden=true;
  form.hidden=false;
  service.focus();
});
one('.close').addEventListener('click',()=>dialog.close());
one('#done').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>trigger?.focus());
