import { NextResponse } from 'next/server';
import { AccessToken } from 'livekit-server-sdk';
import { withUser, fail } from '@/lib/session';
import { normalizeRoomId, isHost } from '@/lib/meeting-utils';
import { meetings } from '@/lib/meetings';
import { aiProvider } from '@/lib/ai';

export const runtime = 'nodejs';

export const POST = withUser(async ({ request, user }) => {
  const { roomId: rawRoomId } = await request.json().catch(() => ({}));
  const roomId = normalizeRoomId(rawRoomId);
  if (!roomId) return fail('Meeting ID is required');
  const meeting = await meetings().findOne({ roomId, status: { $ne: 'ended' } });
  if (!meeting) return fail('Meeting not found or has ended', 404);
  if (!process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET || !process.env.LIVEKIT_URL) {
    return fail('LiveKit is not configured on the server', 503);
  }
  const token = new AccessToken(process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET, {
    identity: String(user.id).slice(0, 64),
    name: user.name || user.email || 'Connectly user',
    ttl: '2h',
    metadata: JSON.stringify({ image: user.image, cover: user.prefs.cover }),
  });
  token.addGrant({ roomJoin: true, room: roomId, canPublish: true, canSubscribe: true, canPublishData: true });
  const jwt = await token.toJwt();
  // Attendance record, used for history and for access to minutes
  await meetings().updateOne({ roomId, participantIds: { $ne: user.id } }, {
    $push: { participants: { id: user.id, name: user.name || user.email, joinedAt: new Date() }, participantIds: user.id },
  });
  return NextResponse.json({
    token: jwt, serverUrl: process.env.LIVEKIT_URL, ai: aiProvider(),
    room: { roomId, title: meeting.title, hostId: String(meeting.createdBy).slice(0, 64), isHost: isHost(user, meeting) },
  });
});
