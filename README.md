# AVORÉL

AI kitchen guide. Tell it what you want to cook, what stove you have and how many people you're feeding, then it walks you through the meal one step at a time, by voice or text.

## Stack
React + Vite, Framer Motion, Supabase (Auth, Postgres with RLS, Edge Function), Web Speech API for voice.

## Run locally
```
cp .env.example .env.local
npm install
npm run dev
```

## Backend
- Tables (all prefixed `avorel_`): `avorel_profiles`, `avorel_sessions`, `avorel_steps`. See `supabase/migrations`.
- Edge Function `avorel-guide` (`supabase/functions/avorel-guide`) builds the plan and answers questions.
- Edge Function secret (set one): `GEMINI_API_KEY`, `GROQ_API_KEY` or `ANTHROPIC_API_KEY` (Supabase Dashboard > Edge Functions > Secrets).
- Auth: email + password only.

## Deploy
Netlify: build `npm run build`, publish `dist`, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Add your site URL under Supabase > Auth > URL Configuration.
