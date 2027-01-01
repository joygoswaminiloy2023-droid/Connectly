import { db } from './mongodb';
import { normalizeRoomId, isMember } from './meeting-utils';

export const meetings = () => db.collection('meetings');

export async function memberMeeting(user, rawRoomId) {
  const meeting = await meetings().findOne({ roomId: normalizeRoomId(rawRoomId) });
  if (!meeting || !isMember(user, meeting)) throw Object.assign(new Error('Meeting not found'), { status: 404 });
  return meeting;
}

// Plain JSON for client components. Invitee emails are only sent to the host.
export function publicMeeting(m, user) {
  return {
    roomId: m.roomId, title: m.title, description: m.description || '', hostName: m.hostName || 'Host',
    status: m.status, isHost: m.createdBy === user.id, durationMin: m.durationMin || 0,
    invitees: m.createdBy === user.id ? m.invitees || [] : [],
    scheduledAt: m.scheduledAt?.toISOString() || null, createdAt: m.createdAt.toISOString(),
    participants: (m.participants || []).map(p => p.name),
  };
}

const mine = user => ({ $or: [{ createdBy: user.id }, { participantIds: user.id }, { invitees: user.email.toLowerCase() }] });

export async function listMeetings(user) {
  const rows = await meetings().find(mine(user)).sort({ createdAt: -1 }).limit(100).toArray();
  return rows.map(m => publicMeeting(m, user));
}

// Scheduled, not ended, and not yet past its end time
export function upcoming(list) {
  return list.filter(m => m.status !== 'ended' && m.scheduledAt && Date.parse(m.scheduledAt) + (m.durationMin || 60) * 60000 > Date.now())
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}
