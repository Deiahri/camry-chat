# Camry Chat

Talk to a 1998 Toyota Camry. Sign in, start a chat, and it answers through the Gemini API. You can rename and delete chats, and edit or delete your own messages.

A small side project. Runs locally against your own Clerk and Gemini keys.

## Setup

You need Node 22 or later, a [Clerk](https://dashboard.clerk.com) app and a [Gemini API key](https://aistudio.google.com/apikey).

```sh
npm install
cp .env.example .env.local   # then fill in the keys
npm run dev
```

Open http://localhost:3100. The SQLite database is created at `data/camry.db` on first use.

## Admin page

`/admin` lists every chat. It's gated to users with the `admin` role, which you can set from the Clerk dashboard.

## Changing the database

Edit `lib/schema.ts`, then run `npm run db:generate`. Migrations are applied the next time the app starts.

## Stack

Next.js, Clerk, Drizzle with SQLite, Tailwind CSS and the Gemini Interactions API.
