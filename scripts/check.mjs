// Tests the services in .env.local:  npm run check
import { MongoClient } from 'mongodb';
import { RoomServiceClient } from 'livekit-server-sdk';

const env = process.env;
async function check(name, fn) {
  try { await fn(); console.log('OK   ' + name); }
  catch (e) { console.log('FAIL ' + name + ': ' + e.message); process.exitCode = 1; }
}
await check('MongoDB', async () => {
  const client = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  try {
    const meetings = client.db(env.MONGODB_DB || 'connectly').collection('meetings');
    await meetings.createIndex({ roomId: 1 }, { unique: true });
    await meetings.createIndex({ createdBy: 1, createdAt: -1 });
    await meetings.createIndex({ participantIds: 1 });
    await meetings.createIndex({ invitees: 1 });
    const db = client.db(env.MONGODB_DB || 'connectly');
    await db.collection('profiles').createIndex({ userId: 1 }, { unique: true });
    await db.collection('boards').createIndex({ roomId: 1 }, { unique: true });
    await db.collection('transcripts').createIndex({ roomId: 1, createdAt: 1 });
    await db.collection('notepads').createIndex({ userId: 1, roomId: 1 }, { unique: true });
    await db.collection('notes').createIndex({ userId: 1, createdAt: -1 });
  } finally { await client.close(); }
});
await check('LiveKit', () => new RoomServiceClient(env.LIVEKIT_URL.replace(/^ws/, 'http'), env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET).listRooms());
console.log(env.GROQ_API_KEY ? 'AI   Groq key set' : env.GEMINI_API_KEY ? 'AI   Gemini key set' : 'AI   off (no GROQ_API_KEY or GEMINI_API_KEY)');
