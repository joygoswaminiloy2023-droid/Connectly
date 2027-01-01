import { NextResponse } from 'next/server';
import { withUser, fail } from '@/lib/session';
import { db } from '@/lib/mongodb';

export const runtime = 'nodejs';
const profiles = () => db.collection('profiles');

// Photos live in the profile, not in the user record, so the session cookie stays small
export const GET = withUser(async ({ request }) => {
  const query = new URL(request.url).searchParams;
  const profile = await profiles().findOne({ userId: query.get('id') || '' });
  const photo = query.get('kind') === 'cover' ? profile?.coverPhoto : profile?.photo;
  if (!photo) return fail('No photo', 404);
  return new NextResponse(Buffer.from(photo, 'base64'), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
});

export const POST = withUser(async ({ request, user }) => {
  const { photo, kind } = await request.json().catch(() => ({}));
  const prefix = 'data:image/jpeg;base64,';
  if (typeof photo !== 'string' || !photo.startsWith(prefix) || photo.length > 600000) return fail('Choose a smaller image');
  const data = photo.slice(prefix.length);
  if (Buffer.from(data, 'base64').readUInt16BE(0) !== 0xffd8) return fail('That file is not an image');
  if (kind === 'cover') {
    const url = `/api/avatar?id=${user.id}&kind=cover&v=${Date.now()}`;
    await profiles().updateOne({ userId: user.id }, { $set: { coverPhoto: data, cover: url } }, { upsert: true });
    return NextResponse.json({ url });
  }
  await profiles().updateOne({ userId: user.id }, { $set: { photo: data } }, { upsert: true });
  // The version number makes browsers load the new picture
  return NextResponse.json({ url: `/api/avatar?id=${user.id}&v=${Date.now()}` });
});
