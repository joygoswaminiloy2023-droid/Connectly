import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { auth } from './auth';
import { db } from './mongodb';

const adminEmails = () => (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean);

export async function getCurrentUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  const u = session?.user;
  if (!u) return null;
  const profile = await db.collection('profiles').findOne({ userId: u.id });
  return {
    id: u.id, name: u.name || '', email: u.email || '', image: u.image || '',
    isAdmin: u.emailVerified === true && adminEmails().includes(String(u.email).toLowerCase()),
    blocked: Boolean(profile?.blocked),
    prefs: { language: profile?.language || 'English', aiDefault: Boolean(profile?.aiDefault), cover: profile?.cover || '' },
  };
}

// For pages
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');
  if (user.blocked) redirect('/blocked');
  return user;
}

// For API routes: wraps a handler with auth and error handling
export function withUser(handler, { admin = false } = {}) {
  return async (request, context) => {
    try {
      const user = await getCurrentUser();
      if (!user) return fail('Sign in required', 401);
      if (user.blocked) return fail('Your account has been blocked', 403);
      if (admin && !user.isAdmin) return fail('Admins only', 403);
      const params = context?.params ? await context.params : {};
      return await handler({ request, user, params });
    } catch (error) {
      if (error.status) return fail(error.message, error.status);
      console.error(error);
      return fail('Server error. Check the terminal running the app.', 500);
    }
  };
}

export const fail = (error, status = 400) => NextResponse.json({ error }, { status });
