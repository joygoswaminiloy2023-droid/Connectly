import { MongoClient } from 'mongodb';
export const dynamic = 'force-dynamic';
export async function GET() {
  const uri = process.env.MONGODB_URI ?? '';
  let client;
  try {
    client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
    await client.db(process.env.MONGODB_DB || 'connectly').command({ ping: 1 });
    return Response.json({ ok: true, length: uri.length });
  } catch (e) {
    const error = `${e.name}: ${e.message}`.replace(/\/\/[^@\s]*@/g, '//****@');
    return Response.json({ ok: false, length: uri.length, error });
  } finally {
    await client?.close();
  }
}
