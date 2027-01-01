import { RoomServiceClient } from 'livekit-server-sdk';
import { meetings } from './meetings';

export async function endMeeting(roomId) {
  await meetings().updateOne({ roomId }, { $set: { status: 'ended', endedAt: new Date(), updatedAt: new Date() } });
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  // Disconnect everyone. Fails harmlessly if the room is already empty.
  if (LIVEKIT_URL) await new RoomServiceClient(LIVEKIT_URL.replace(/^ws/, 'http'), LIVEKIT_API_KEY, LIVEKIT_API_SECRET).deleteRoom(roomId).catch(() => {});
}
