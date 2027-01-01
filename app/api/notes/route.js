import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { withUser, fail } from '@/lib/session';
import { db } from '@/lib/mongodb';
import { memberMeeting } from '@/lib/meetings';

export const runtime = 'nodejs';

export const POST = withUser(async ({ request, user }) => {
  const body = await request.json().catch(() => ({}));
  const text = String(body.text || '').trim().slice(0, 2000);
  if (!text) return fail('Write something to save');
  const meeting = body.roomId ? await memberMeeting(user, body.roomId) : null;
  const note = { userId: user.id, roomId: meeting?.roomId || null, title: meeting?.title || '', text, source: 'manual', createdAt: new Date() };
  const { insertedId } = await db.collection('notes').insertOne(note);
  return NextResponse.json({ id: String(insertedId) }, { status: 201 });
});

export const DELETE = withUser(async ({ request, user }) => {
  const id = new URL(request.url).searchParams.get('id');
  if (!ObjectId.isValid(id)) return fail('Invalid note');
  await db.collection('notes').deleteOne({ _id: new ObjectId(id), userId: user.id });
  return NextResponse.json({ ok: true });
});
