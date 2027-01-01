import { NextResponse } from 'next/server';
import { withUser } from '@/lib/session';
import { db } from '@/lib/mongodb';
import { LANGUAGES } from '@/lib/languages';
import { isAvatar } from '@/lib/covers';

export const runtime = 'nodejs';

export const PATCH = withUser(async ({ request, user }) => {
  const body = await request.json().catch(() => ({}));
  const set = {};
  if (LANGUAGES.includes(body.language)) set.language = body.language;
  if (typeof body.aiDefault === 'boolean') set.aiDefault = body.aiDefault;
  // Uploaded covers are saved by /api/avatar
  if (body.cover === '' || isAvatar(body.cover)) set.cover = body.cover;
  if (Object.keys(set).length) await db.collection('profiles').updateOne({ userId: user.id }, { $set: set }, { upsert: true });
  return NextResponse.json({ ok: true });
});
