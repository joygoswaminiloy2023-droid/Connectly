import { NextResponse } from 'next/server';
import { withUser, fail } from '@/lib/session';
import { db } from '@/lib/mongodb';
import { memberMeeting } from '@/lib/meetings';

export const runtime = 'nodejs';
const pads = () => db.collection('notepads');

// One private notepad per person per meeting
export const GET = withUser(async ({ request, user }) => {
  const { roomId } = await memberMeeting(user, new URL(request.url).searchParams.get('roomId'));
  const pad = await pads().findOne({ userId: user.id, roomId });
  return NextResponse.json({ text: pad?.text || '' });
});

export const PUT = withUser(async ({ request, user }) => {
  const body = await request.json().catch(() => ({}));
  if (typeof body.text !== 'string') return fail('Nothing to save');
  const { roomId } = await memberMeeting(user, body.roomId);
  await pads().updateOne({ userId: user.id, roomId }, { $set: { text: body.text.slice(0, 20000), updatedAt: new Date() } }, { upsert: true });
  return NextResponse.json({ ok: true });
});
