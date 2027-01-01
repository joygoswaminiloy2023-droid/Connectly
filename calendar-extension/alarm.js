import { load } from './store.js';
import { chime } from './sound.js';

const query = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
$('title').textContent = query.get('title');
$('message').textContent = query.get('message');
const link = query.get('link');
$('join').hidden = !link;

const { volume } = await load();
const context = new AudioContext();
context.resume();
chime(context, volume);
const loop = setInterval(() => chime(context, volume), 1500);
setTimeout(() => clearInterval(loop), 60000); // stops after one minute

async function done() {
  chrome.notifications.clear(`event|${query.get('id')}`);
  window.close();
}
$('join').onclick = () => { if (/^https?:\/\//.test(link)) chrome.tabs.create({ url: link }); done(); };
$('snooze').onclick = async () => { await chrome.runtime.sendMessage({ type: 'snooze', id: query.get('id') }); done(); };
$('dismiss').onclick = done;
