import { NextResponse } from 'next/server';
import { withUser, fail } from '@/lib/session';
import { createRoomCode, normalizeRoomId } from '@/lib/meeting-utils';
import { meetings, listMeetings, publicMeeting } from '@/lib/meetings';
import { mailConfigured, sendInvites } from '@/lib/mail';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

export const GET = withUser(async ({ user }) => NextResponse.json({ meetings: await listMeetings(user) }));

export const POST = withUser(async ({ request, user }) => {
  const body = await request.json().catch(() => ({}));
  const title = String(body.title || '').trim().slice(0, 100) || 'Quick meeting';
  const meeting = {
    roomId: createRoomCode(), title, createdBy: user.id, hostName: user.name || 'Host', hostEmail: user.email,
    status: 'active', participants: [], participantIds: [], createdAt: new Date(), updatedAt: new Date(),
  };
  if (body.scheduledAt) {
    const when = new Date(body.scheduledAt);
    if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() - 60000) return fail('Pick a date and time in the future');
    meeting.scheduledAt = when;
    meeting.durationMin = Math.min(Math.max(Math.round(Number(body.durationMin)) || 30, 5), 480);
    meeting.description = String(body.description || '').trim().slice(0, 1000);
    meeting.invitees = [...new Set(String(body.invitees || '').toLowerCase().split(/[\s,;]+/).filter(e => /^[^@]+@[^@]+\.[^@]+$/.test(e)))].slice(0, 50);
  }
  // Limits how much email one account can send
  if (meeting.invitees?.length) rateLimit(`invite:${user.id}`, 5, 3600000);
  await meetings().insertOne(meeting);
  let email = null;
  if (meeting.invitees?.length) email = mailConfigured() ? await sendInvites(meeting, user, String(body.timeZone || '')) : { off: true };
  return NextResponse.json({ meeting: publicMeeting(meeting, user), email }, { status: 201 });
});

export const PATCH = withUser(async ({ request }) => {
  const body = await request.json().catch(() => ({}));
  const roomId = normalizeRoomId(body.roomId);
  if (!roomId) return fail('Meeting ID is required');
  const meeting = await meetings().findOne({ roomId });
  if (!meeting) return fail('Meeting not found', 404);
  if (meeting.status === 'ended') return fail('This meeting has ended', 410);
  return NextResponse.json({ meeting: { roomId: meeting.roomId, title: meeting.title } });
});
