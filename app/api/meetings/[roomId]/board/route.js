import { NextResponse } from 'next/server';
import { withUser, fail } from '@/lib/session';
import { db } from '@/lib/mongodb';
import { isHost } from '@/lib/meeting-utils';
import { memberMeeting } from '@/lib/meetings';
import { cleanItem } from '@/lib/board';

export const runtime = 'nodejs';
const boards = () => db.collection('boards');

export const GET = withUser(async ({ user, params }) => {
  const { roomId } = await memberMeeting(user, params.roomId);
  const board = await boards().findOne({ roomId });
  return NextResponse.json({ items: Object.values(board?.items || {}).sort((a, b) => a.at - b.at) });
});

export const POST = withUser(async ({ request, user, params }) => {
  const meeting = await memberMeeting(user, params.roomId);
  const { roomId } = meeting;
  if (meeting.status === 'ended') return fail('This meeting has ended', 410);
  const body = await request.json().catch(() => ({}));
  if (body.type === 'add') {
    const item = cleanItem(body.item);
    if (!item) return fail('Invalid item');
    const board = await boards().findOne({ roomId });
    if (Object.keys(board?.items || {}).length >= 2000) return fail('The whiteboard is full. Clear it to continue.', 409);
    await boards().updateOne({ roomId }, { $set: { [`items.${item.id}`]: item } }, { upsert: true });
  } else if (body.type === 'remove' && /^[a-z0-9]{6,24}$/.test(body.id)) {
    await boards().updateOne({ roomId }, { $unset: { [`items.${body.id}`]: '' } });
  } else if (body.type === 'clear') {
    if (!isHost(user, meeting)) return fail('Only the host can clear the board', 403);
    await boards().updateOne({ roomId }, { $set: { items: {} } });
  } else return fail('Unknown action');
  return NextResponse.json({ ok: true });
});
