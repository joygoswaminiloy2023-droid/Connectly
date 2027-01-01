// Shared by the background worker and the pages
export const DEFAULTS = { url: 'http://localhost:3000', offsets: [10, 0], sound: true, volume: 0.6, perEvent: {}, personal: [], meetings: [], fired: {}, snoozed: [], lastSync: 0, error: '' };
export const OFFSETS = [[0, 'At start time'], [5, '5 minutes before'], [6, '6 minutes before'], [10, '10 minutes before'], [15, '15 minutes before'], [30, '30 minutes before'], [60, '1 hour before'], [1440, '1 day before']];

export const load = async () => ({ ...DEFAULTS, ...(await chrome.storage.local.get(Object.keys(DEFAULTS))) });
export const save = change => chrome.storage.local.set(change);

// Connectly meetings and your own reminders in one list
export function events(data) {
  return [
    ...data.meetings.map(m => ({ id: m.roomId, title: m.title, start: Date.parse(m.scheduledAt), minutes: m.durationMin || 30, note: m.description, link: `${data.url}/meeting/${m.roomId}`, meeting: true })),
    ...data.personal.map(p => ({ id: p.id, title: p.title, start: p.start, minutes: 0, note: p.note, link: '', meeting: false })),
  ].sort((a, b) => a.start - b.start);
}
// A personal reminder rings at its own time unless you choose otherwise
export const offsetsFor = (data, event) => data.perEvent[event.id] ?? (event.meeting ? data.offsets : [0]);
