<p align="center">
  <img src="docs/banner.svg" alt="Connectly: great conversations start here" width="100%">
</p>

<p align="center">
  <a href="https://connectly-omega.vercel.app"><b>🚀 Live demo</b></a> ·
  <a href="#-features">Features</a> ·
  <a href="#%EF%B8%8F-how-it-compares">Compare</a> ·
  <a href="#-run-locally">Run locally</a> ·
  <a href="#-deploy-on-vercel">Deploy</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15-000?logo=nextdotjs" alt="Next.js 15">
  <img src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white" alt="MongoDB Atlas">
  <img src="https://img.shields.io/badge/LiveKit-WebRTC-8b5cf6" alt="LiveKit">
  <img src="https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
</p>

## 🎯 The problem it solves

| The problem | What Connectly does |
|---|---|
| ⏱️ Free plans cut group calls off mid-discussion | The app sets no per-meeting timer |
| 🧩 Whiteboard, notes, calendar and recorder live in separate apps | All of them sit beside the call |
| ✍️ Someone has to stop listening to take minutes | The AI assistant transcribes and writes them |
| 🔗 Meeting links and schedules get lost in chats | Scheduling, invitations, reminders and history in one place |

## 🌐 Live demo

**<https://connectly-omega.vercel.app>**

<p align="center">
  <a href="https://connectly-omega.vercel.app">
    <img src="docs/home.jpg" alt="Connectly home page" width="100%">
  </a>
</p>

## ✨ Features

| | |
|---|---|
| 🎥 **Video meetings** | Instant or scheduled, with audio, video and screen sharing |
| 💬 **In-call tools** | Chat, emoji reactions, raise hand and a shared whiteboard |
| 🤖 **AI assistant** | Transcription and minutes, with your choice of Groq or Gemini |
| 📅 **Scheduling** | Agenda, invitees, calendar export and a reminder extension |
| 📝 **Notes and history** | Private notepad, saved notes, PDF downloads, deletable ended meetings |
| 🖼️ **Backgrounds** | Virtual backgrounds inside the meeting |
| ⏺️ **Screen recorder** | Record and save without another app |
| 🛡️ **Accounts** | Google sign-in, profile, dashboard and admin panel |

## ⚖️ How it compares

| Free plan | **Connectly** | Zoom Basic | Google Meet | Microsoft Teams |
|---|---|---|---|---|
| Group meeting limit | **No app timer** ¹ | 40 min | 60 min | 60 min |
| People at once | Up to 100 ¹ | 100 | 100 | 100 |
| AI meeting notes | **Yes** ² | 3 summaries a month | Not included | Not included |
| Recording | Screen recorder | On your computer | Not included | Not included |
| Host it yourself | **Yes** | No | No | No |

¹ On LiveKit Cloud's free plan, all meetings share 5,000 participant-minutes a month and 100 simultaneous connections. Six people get about 13 hours a month.<br>
² Needs your own Groq or Gemini API key, within that provider's limits.

<sub>Free plan limits checked in January 2027. They change, so check each provider.</sub>

**Where the others are stronger:** they are mature products with native mobile apps, large-scale infrastructure and dedicated support. Connectly is a good fit for students, small teams and anyone who wants to run their own meeting app.

## 🔄 How a meeting works

```mermaid
flowchart LR
  A([Sign in with Google]) --> B[Create or schedule]
  B --> C[Share the meeting ID]
  C --> D{{Live room}}
  D --> E[Chat · Whiteboard · Notes]
  D --> F[AI transcript]
  F --> G([Meeting minutes])
```

## 🧰 Tech stack

Next.js App Router, React, Tailwind CSS, Better Auth, MongoDB Atlas, LiveKit and Nodemailer.

## 🚀 Run locally

You need Node.js 20.9+, a MongoDB Atlas database, Google OAuth credentials and a LiveKit project.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run check                # creates the database indexes
npm run dev
```

Open <http://localhost:3000>. In Google Cloud Console, add this redirect URI:
`http://localhost:3000/api/auth/callback/google`

<details>
<summary><b>🔑 Environment variables</b></summary>

| Variable | Purpose |
|---|---|
| `BETTER_AUTH_SECRET` | Random value, at least 32 characters |
| `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` | App origin, no trailing slash |
| `MONGODB_URI`, `MONGODB_DB` | Database connection and name |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Video server |
| `GROQ_API_KEY`, `GEMINI_API_KEY` | AI assistant (optional; set both to let users choose) |
| `AI_PROVIDER` | Default model: `groq` or `gemini` |
| `ADMIN_EMAILS` | Who can open `/admin` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Email invitations (optional) |

Never commit `.env.local`.

</details>

## ☁️ Deploy on Vercel

1. Import the repository into Vercel.
2. Add the environment variables in Project Settings.
3. Set both app URL variables to your HTTPS domain.
4. Add `https://YOUR_DOMAIN/api/auth/callback/google` to Google OAuth.
5. Deploy. Redeploy after changing any variable.

## 🔒 Privacy note

While the AI assistant is on, that user's microphone audio is sent to the chosen AI provider. Tell your participants, and remember that transcripts can contain mistakes.

---

<p align="center">Developed by <b>Joy Goswami Niloy</b></p>
