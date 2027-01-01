import { NextResponse } from 'next/server';
import { withUser, fail } from '@/lib/session';
import { db } from '@/lib/mongodb';
import { memberMeeting } from '@/lib/meetings';
import { aiProvider, transcribe } from '@/lib/ai';
import { SPEECH_CODES } from '@/lib/languages';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 60;

export const POST = withUser(async ({ request, user, params }) => {
  if (!aiProvider()) return fail('AI is not configured. Add GROQ_API_KEY or GEMINI_API_KEY.', 503);
  const { roomId } = await memberMeeting(user, params.roomId);
  rateLimit(`stt:${user.id}`, 12, 60000);
  const form = await request.formData();
  const audio = form.get('audio');
  if (!audio?.size || audio.size > 2_000_000) return fail('Invalid audio');
  const text = (await transcribe(audio, SPEECH_CODES[form.get('language')])).slice(0, 5000);
  if (text) await db.collection('transcripts').insertOne({ roomId, userId: user.id, name: user.name || user.email, text, createdAt: new Date() });
  return NextResponse.json({ text });
});
