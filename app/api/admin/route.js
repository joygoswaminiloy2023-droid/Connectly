import { NextResponse } from 'next/server';
import { withUser, fail } from '@/lib/session';
import { db } from '@/lib/mongodb';

export const runtime = 'nodejs';

export const PATCH = withUser(async ({ request, user }) => {
  const { userId, blocked } = await request.json().catch(() => ({}));
  if (typeof userId !== 'string' || typeof blocked !== 'boolean') return fail('Invalid request');
  if (userId === user.id) return fail('You cannot block yourself');
  await db.collection('profiles').updateOne({ userId }, { $set: { blocked } }, { upsert: true });
  return NextResponse.json({ ok: true });
}, { admin: true });
