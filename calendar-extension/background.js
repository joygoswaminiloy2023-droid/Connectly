import { load, save, events, offsetsFor } from './store.js';

const LATE = 12 * 3600000; // a personal reminder missed while the computer was off still rings within 12 hours
let queue = Promise.resolve();
const inOrder = fn => (queue = queue.then(fn).catch(console.error));

async function sync() {
  const data = await load();
  try {
    // Uses the sign-in you already have in this browser
    const response = await fetch(`${data.url}/api/meetings`, { credentials: 'include', cache: 'no-store' });
    if (response.status === 401) throw new Error('Sign in to Connectly in this browser to see your meetings.');
    if (!response.ok) throw new Error(`Connectly answered with error ${response.status}.`);
    const { meetings } = await response.json();
    await save({ meetings: meetings.filter(m => m.scheduledAt && m.status !== 'ended'), lastSync: Date.now(), error: '' });
  } catch (e) {
    await save({ error: e instanceof TypeError ? `Cannot reach ${data.url}. Is Connectly running?` : e.message });
  }
}

async function ring(event, late) {
  const data = await load();
  const when = new Date(event.start).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  const left = Math.round((event.start - Date.now()) / 60000);
  const message = `${left > 0 ? `Starts in ${left} min` : late ? 'Missed reminder' : 'Starting now'} · ${when}`;
  const id = `event|${event.id}`;
  await chrome.notifications.create(id, {
    type: 'basic', iconUrl: 'icons/128.png', title: event.title, message, priority: 2, requireInteraction: true,
    buttons: [{ title: event.link ? 'Join' : 'Open calendar' }, { title: 'Snooze 5 min' }],
  });
  if (data.sound) {
    const query = new URLSearchParams({ id: event.id, title: event.title, message, link: event.link });
    await chrome.windows.create({ url: `alarm.html?${query}`, type: 'popup', width: 420, height: 320, focused: true });
  }
}

async function tick() {
  const data = await load();
  const now = Date.now(), list = events(data), fired = {};
  let next = Infinity, todayOrSoon;
  const snoozed = [];
  for (const event of list) {
    let due = false, late = false;
    for (const offset of offsetsFor(data, event)) {
      const at = event.start - offset * 60000;
      const key = `${event.id}|${event.start}|${offset}`;
      if (data.fired[key]) { fired[key] = true; continue; }
      if (at > now) { next = Math.min(next, at); continue; }
      const end = event.meeting ? event.start + event.minutes * 60000 : event.start + LATE;
      fired[key] = true;
      if (now <= end) { due = true; late ||= now - at > 120000; }
    }
    if (due) await ring(event, late);
    if (!todayOrSoon && event.start > now) todayOrSoon = event;
  }
  for (const s of data.snoozed) {
    if (s.at > now) { snoozed.push(s); next = Math.min(next, s.at); continue; }
    const event = list.find(e => e.id === s.id);
    if (event) await ring(event);
  }
  await save({ fired, snoozed });
  if (next < Infinity) chrome.alarms.create('next', { when: next });
  // Badge: minutes until the next event, within the coming hour
  const minutes = todayOrSoon ? Math.ceil((todayOrSoon.start - now) / 60000) : 0;
  await chrome.action.setBadgeBackgroundColor({ color: '#7c3aed' });
  await chrome.action.setBadgeText({ text: minutes > 0 && minutes <= 60 ? `${minutes}m` : '' });
}

const refresh = () => inOrder(async () => { await sync(); await tick(); });

async function openCalendar() {
  const url = chrome.runtime.getURL('calendar.html');
  const [tab] = await chrome.tabs.query({ url });
  if (tab) return chrome.windows.update(tab.windowId, { focused: true });
  return chrome.windows.create({ url, type: 'popup', width: 1000, height: 760 });
}

function start() { chrome.alarms.create('sync', { periodInMinutes: 0.5 }); refresh(); }
chrome.runtime.onInstalled.addListener(start);
chrome.runtime.onStartup.addListener(start);
chrome.alarms.onAlarm.addListener(a => (a.name === 'sync' ? refresh() : inOrder(tick)));
chrome.action.onClicked.addListener(openCalendar);

// Sync as soon as a meeting is scheduled, edited, cancelled or ended on the Connectly site.
// Only the address and method of the request are looked at, never its contents.
chrome.webRequest.onCompleted.addListener(async details => {
  if (details.method === 'GET' || details.tabId < 0) return;
  const { url } = await load();
  if (details.url.startsWith(`${url}/api/meetings`)) refresh();
}, { urls: ['http://localhost/*', 'https://*/*'], types: ['xmlhttprequest'] });

async function snooze(id) {
  const data = await load();
  await save({ snoozed: [...data.snoozed.filter(s => s.id !== id), { id, at: Date.now() + 5 * 60000 }] });
  await tick();
}
chrome.notifications.onButtonClicked.addListener(async (notification, button) => {
  const id = notification.split('|')[1];
  chrome.notifications.clear(notification);
  if (button === 1) return inOrder(() => snooze(id));
  const event = events(await load()).find(e => e.id === id);
  if (event?.link) chrome.tabs.create({ url: event.link }); else openCalendar();
});
chrome.notifications.onClicked.addListener(n => { chrome.notifications.clear(n); openCalendar(); });
chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  const job = message.type === 'snooze' ? inOrder(() => snooze(message.id)) : message.type === 'refresh' ? refresh() : inOrder(tick);
  job.then(() => reply(true));
  return true;
});
