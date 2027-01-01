import { NextResponse } from 'next/server';
import { withUser, fail } from '@/lib/session';
import { db } from '@/lib/mongodb';
import { memberMeeting } from '@/lib/meetings';
import { aiProvider, writeMinutes } from '@/lib/ai';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 60;

const view = m => m && { language: m.language, content: m.content, createdAt: m.createdAt.toISOString() };
const transcriptOf = roomId => db.collection('transcripts').find({ roomId }, { projection: { _id: 0, name: 1, text: 1, createdAt: 1 } }).sort({ createdAt: 1 }).limit(3000).toArray();

export const GET = withUser(async ({ user, params }) => {
  const { roomId } = await memberMeeting(user, params.roomId);
  const [transcript, minutes] = await Promise.all([transcriptOf(roomId), db.collection('minutes').findOne({ roomId }, { sort: { createdAt: -1 } })]);
  return NextResponse.json({ transcript, minutes: view(minutes), ai: aiProvider() });
});

export const POST = withUser(async ({ request, user, params }) => {
  if (!aiProvider()) return fail('AI is not configured. Add GROQ_API_KEY or GEMINI_API_KEY.', 503);
  const { roomId } = await memberMeeting(user, params.roomId);
  rateLimit(`minutes:${user.id}`, 5, 600000);
  const body = await request.json().catch(() => ({}));
  const language = String(body.language || user.prefs.language).replace(/[^\p{L}\p{M} ()-]/gu, '').slice(0, 40) || 'English';
  const lines = (await transcriptOf(roomId)).map(t => `${t.name}: ${t.text}`);
  if (!lines.length) return fail('There is no transcript yet. Turn on the AI assistant and speak first.', 409);
  const content = await writeMinutes(lines, language);
  const minutes = { roomId, language, content, createdBy: user.id, createdAt: new Date() };
  await db.collection('minutes').insertOne(minutes);
  return NextResponse.json({ minutes: view(minutes) });
});
