import { NextResponse } from 'next/server';
import { withUser, fail } from '@/lib/session';
import { db } from '@/lib/mongodb';
import { normalizeRoomId, isHost } from '@/lib/meeting-utils';
import { meetings } from '@/lib/meetings';
import { endMeeting } from '@/lib/end-meeting';

export const runtime = 'nodejs';

async function hosted(user, params) {
  const meeting = await meetings().findOne({ roomId: normalizeRoomId(params.roomId) });
  if (!meeting || !(isHost(user, meeting) || user.isAdmin)) throw Object.assign(new Error('Only the host can do this'), { status: 403 });
  return meeting;
}

// Edit a meeting's details (host only)
export const PUT = withUser(async ({ request, user, params }) => {
  const meeting = await hosted(user, params);
  if (!isHost(user, meeting)) return fail('Only the host can do this', 403);
  if (meeting.status === 'ended') return fail('This meeting has ended', 410);
  const body = await request.json().catch(() => ({}));
  const title = String(body.title || '').trim().slice(0, 100);
  if (!title) return fail('Enter a title');
  const when = new Date(body.scheduledAt);
  // An unchanged start time may already be in the past, for example when the meeting has begun
  const moved = when.getTime() !== meeting.scheduledAt?.getTime();
  if (Number.isNaN(when.getTime()) || (moved && when.getTime() < Date.now() - 60000)) return fail('Pick a date and time in the future');
  await meetings().updateOne({ roomId: meeting.roomId }, { $set: {
    title, scheduledAt: when,
    durationMin: Math.min(Math.max(Math.round(Number(body.durationMin)) || 30, 5), 480),
    description: String(body.description || '').trim().slice(0, 1000),
    invitees: [...new Set(String(body.invitees || '').toLowerCase().split(/[\s,;]+/).filter(e => /^[^@]+@[^@]+\.[^@]+$/.test(e)))].slice(0, 50),
    updatedAt: new Date(),
  } });
  return NextResponse.json({ ok: true });
});

// End the meeting
export const PATCH = withUser(async ({ user, params }) => {
  await endMeeting((await hosted(user, params)).roomId);
  return NextResponse.json({ ok: true });
});

// Cancel a scheduled meeting nobody has joined
export const DELETE = withUser(async ({ user, params }) => {
  const meeting = await hosted(user, params);
  if (meeting.participantIds?.length) return fail('This meeting already took place. End it instead.', 409);
  await meetings().deleteOne({ roomId: meeting.roomId });
  await db.collection('boards').deleteOne({ roomId: meeting.roomId });
  return NextResponse.json({ ok: true });
});
