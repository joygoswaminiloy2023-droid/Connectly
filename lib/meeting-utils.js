import { randomBytes } from 'node:crypto';
export function createRoomCode() {
  return randomBytes(5).toString('hex').toUpperCase();
}
export function normalizeRoomId(value) {
  return String(value || '').trim().replace(/[^a-zA-Z0-9-]/g, '').slice(0, 64);
}
export const isHost = (user, m) => m.createdBy === user.id;
// Joined the meeting at least once: may see transcript, minutes and whiteboard
export const isMember = (user, m) => isHost(user, m) || Boolean(m.participantIds?.includes(user.id));
