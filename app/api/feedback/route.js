import { NextResponse } from 'next/server';
import { db } from '@/lib/mongodb';
import { getCurrentUser, withUser, fail } from '@/lib/session';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const message = String(body.message || '').trim().slice(0, 2000);
    if (!message) return fail('Write your feedback first');
    const list = db.collection('feedback');
    // Simple flood protection
    if (await list.countDocuments({ createdAt: { $gt: new Date(Date.now() - 60000) } }) >= 20) return fail('Too many messages. Try again in a minute.', 429);
    const user = await getCurrentUser().catch(() => null);
    await list.insertOne({ message, name: user?.name || 'Guest', email: user?.email || '', createdAt: new Date() });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return fail('Could not send. Please use the email link.', 500);
  }
}

export const GET = withUser(async () => {
  const rows = await db.collection('feedback').find().sort({ createdAt: -1 }).limit(100).toArray();
  return NextResponse.json(rows.map(({ _id, ...r }) => ({ id: String(_id), ...r })));
}, { admin: true });
