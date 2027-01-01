# Connectly — video meeting starter

A JavaScript-first Next.js App Router starter for a Zoom-style meeting app using MongoDB Atlas, Better Auth (Google OAuth), and LiveKit.

## Features

- Google sign-in, profile page, user dashboard, admin dashboard
- Instant and scheduled meetings with agenda, invitee list and calendar export
- LiveKit video, audio and screen sharing
- Emoji reactions, raise hand, chat with emoji picker, shared whiteboard
- Personal meeting notepad, screen recorder, PDF downloads
- Calendar extension with alarm reminders (`calendar-extension/`)
- Optional AI assistant (Groq or Gemini): per-user transcription, minutes in a chosen language, saved notes

## Admin and AI setup

1. Add the new variables from `.env.example` to `.env.local`.
2. `ADMIN_EMAILS`: the Google email(s) that can open `/admin`.
3. AI: set `GROQ_API_KEY` or `GEMINI_API_KEY`. Without a key the assistant switch is disabled and everything else works.
4. Run `npm run check` once to create the database indexes.

While the assistant is on, that user's microphone audio is sent to the AI provider. Check the provider's data terms and tell your participants. AI transcripts can contain mistakes. Invitations are emailed when `SMTP_USER` and `SMTP_PASS` are set.

## Requirements

- Node.js 20.9+
- MongoDB Atlas database and connection string
- Google OAuth credentials
- LiveKit Cloud project or self-hosted LiveKit server

## Run locally

1. Copy `.env.example` to `.env.local`.
2. Fill in all secrets and connection values.
3. In Google Cloud Console, configure an OAuth Web application. Add this authorized redirect URI:

   `http://localhost:3000/api/auth/callback/google`

   Add your production callback too, for example `https://YOUR_DOMAIN/api/auth/callback/google`.
4. In MongoDB Atlas, create a database user, allow your development IP, and copy the SRV connection string into `MONGODB_URI`.
5. Create a LiveKit project and copy its WebSocket URL, API key, and API secret into `.env.local`.
6. Install and start:

   ```bash
   npm install
   npm run dev
   ```

7. Open `http://localhost:3000`.

## Important environment variables

- `BETTER_AUTH_SECRET`: use a cryptographically random value of at least 32 characters.
- `BETTER_AUTH_URL`: app origin, no trailing slash.
- `NEXT_PUBLIC_APP_URL`: same app origin; this is public.
- `MONGODB_URI`: Atlas connection string; never expose it to the browser.
- `MONGODB_DB`: database name, defaults to `connectly`.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: Google OAuth credentials.
- `LIVEKIT_URL`: LiveKit WebSocket URL (`wss://...`).
- `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`: server-only credentials.

## Deployment

### Vercel (Next.js app)

- Import or deploy this project to Vercel.
- Add every `.env.local` variable in Vercel Project Settings → Environment Variables.
- Set `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to the production HTTPS origin.
- Add the production Google OAuth callback URI: `https://YOUR_DOMAIN/api/auth/callback/google`.
- Redeploy after changing environment variables.

### MongoDB Atlas

- Add the production deployment's outbound network access according to your Atlas network policy. Avoid `0.0.0.0/0` for production unless you understand the exposure.
- Use a least-privilege database user and a dedicated database.

### LiveKit

- Use LiveKit Cloud or a properly operated persistent LiveKit server.
- Do not deploy the media server inside Vercel serverless functions.
- Keep API key and secret only on the server. The `/api/livekit/token` route validates the signed-in user and verifies that the room exists before minting a token.

## Current access model

This initial version requires a signed-in Connectly account to create or join rooms. Meeting IDs are unguessable random codes. The API verifies a room exists before issuing a LiveKit token. A production release should add invitation/guest policies, meeting expiry, host moderation, participant audit records, abuse reporting, and rate limits.

## Suggested next build stages

1. Email reminders, waiting room, co-host permissions.
2. Persistent chat, polls, breakout rooms.
3. Recording with explicit consent and secure storage.
4. Shared rate limiting and automated tests.
