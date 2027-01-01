import { load, save, events, offsetsFor, OFFSETS } from './store.js';
import { chime } from './sound.js';

const $ = id => document.getElementById(id);
let data = await load();
let month = new Date(); month.setDate(1);
let selected = new Date().toDateString();
let settingsFilled = false;
const poke = type => chrome.runtime.sendMessage({ type });

// Text is always set with textContent, so meeting titles cannot inject markup
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
const time = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function offsetBoxes(chosen, onChange) {
  return el('div', { className: 'offsets' }, ...OFFSETS.map(([value, label]) => {
    const box = el('input', { type: 'checkbox', value, checked: chosen.includes(value) });
    if (onChange) box.onchange = () => onChange(value, box.checked);
    return el('label', { className: 'check' }, box, ` ${label}`);
  }));
}

function card(event) {
  const chosen = offsetsFor(data, event);
  const actions = el('div', { className: 'row' });
  if (event.link) actions.append(el('button', { className: 'primary', textContent: 'Join', onclick: () => chrome.tabs.create({ url: event.link }) }));
  else actions.append(el('button', { textContent: 'Delete', onclick: async () => { await save({ personal: data.personal.filter(p => p.id !== event.id) }); poke('tick'); } }));
  const reminders = el('details', {}, el('summary', { textContent: `⏰ ${chosen.length} reminder${chosen.length === 1 ? '' : 's'}` }),
    offsetBoxes(chosen, async (value, on) => {
      const next = on ? [...chosen, value] : chosen.filter(v => v !== value);
      // Reminder times already past are marked as done, so ticking one does not ring at once
      const fired = { ...data.fired };
      if (on && event.start - value * 60000 <= Date.now()) fired[`${event.id}|${event.start}|${value}`] = true;
      await save({ perEvent: { ...data.perEvent, [event.id]: next }, fired }); poke('tick');
    }));
  reminders.dataset.id = event.id;
  return el('article', {}, el('strong', { textContent: event.title }),
    el('div', { className: 'muted', textContent: `${time(event.start)}${event.minutes ? ` · ${event.minutes} min` : ''}${event.meeting ? '' : ' · My reminder'}` }),
    el('div', { className: 'muted', textContent: event.note || '' }), reminders, actions);
}

function render() {
  const list = events(data);
  const open = new Set([...document.querySelectorAll('#day details[open]')].map(d => d.dataset.id));
  $('month').textContent = month.toLocaleDateString([], { month: 'long', year: 'numeric' });
  const first = new Date(month); first.setDate(1 - month.getDay());
  $('grid').replaceChildren(...Array.from({ length: 42 }, (_, i) => {
    const day = new Date(first); day.setDate(first.getDate() + i);
    const mine = list.filter(e => new Date(e.start).toDateString() === day.toDateString());
    const cell = el('button', { className: ['cell', day.getMonth() !== month.getMonth() && 'other', day.toDateString() === new Date().toDateString() && 'today', day.toDateString() === selected && 'selected'].filter(Boolean).join(' '), onclick: () => { selected = day.toDateString(); render(); } }, el('span', { textContent: day.getDate() }));
    cell.append(...mine.slice(0, 3).map(e => el('em', { className: e.meeting ? '' : 'personal', textContent: `${time(e.start)} ${e.title}` })));
    if (mine.length > 3) cell.append(el('small', { textContent: `+${mine.length - 3} more` }));
    return cell;
  }));
  $('dayTitle').textContent = new Date(selected).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
  const today = list.filter(e => new Date(e.start).toDateString() === selected);
  $('day').replaceChildren(...(today.length ? today.map(card) : [el('p', { className: 'muted', textContent: 'Nothing planned.' })]));
  document.querySelectorAll('#day details').forEach(d => { d.open = open.has(d.dataset.id); });
  $('status').textContent = data.error || (data.lastSync ? `Synced with ${data.url} at ${time(data.lastSync)}` : 'Not synced yet.');
  $('status').classList.toggle('error', Boolean(data.error));
  if (!settingsFilled) {
    const form = $('settings');
    form.url.value = data.url; form.sound.checked = data.sound; form.volume.value = data.volume;
    $('defaults').replaceChildren(offsetBoxes(data.offsets));
    settingsFilled = true;
  }
}

$('prev').onclick = () => { month.setMonth(month.getMonth() - 1); render(); };
$('next').onclick = () => { month.setMonth(month.getMonth() + 1); render(); };
$('today').onclick = () => { month = new Date(); month.setDate(1); selected = new Date().toDateString(); render(); };
// Meetings changed on another device show up when you come back to this window
window.addEventListener('focus', () => poke('refresh'));
$('schedule').onclick = () => chrome.tabs.create({ url: `${data.url}/schedule` });
$('test').onclick = () => chime(new AudioContext(), Number($('settings').volume.value));

$('add').onsubmit = async e => {
  e.preventDefault();
  const form = e.target, start = new Date(form.when.value).getTime();
  if (start <= Date.now()) return alert('Pick a time in the future.');
  await save({ personal: [...data.personal, { id: crypto.randomUUID(), title: form.title.value.trim(), note: form.note.value.trim(), start }] });
  selected = new Date(start).toDateString(); month = new Date(start); month.setDate(1);
  form.reset(); poke('tick');
};

$('settings').onsubmit = async e => {
  e.preventDefault();
  const form = e.target;
  const url = new URL(form.url.value).origin;
  // A deployed site needs your permission once
  if (url !== 'http://localhost:3000') {
    if (!url.startsWith('https://')) return alert('Use an https:// address, or http://localhost:3000.');
    if (!await chrome.permissions.request({ origins: [`${url}/*`] })) return;
  }
  const offsets = [...document.querySelectorAll('#defaults input:checked')].map(i => Number(i.value));
  await save({ url, offsets, sound: form.sound.checked, volume: Number(form.volume.value), ...(url !== data.url && { meetings: [], lastSync: 0 }) });
  form.url.value = url;
  poke('refresh');
  alert('Saved.');
};

chrome.storage.onChanged.addListener(async () => { data = await load(); render(); });
render();
poke('refresh');
