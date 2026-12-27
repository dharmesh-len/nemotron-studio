# Nemotron Studio (Vercel + Supabase)

Public, multi-user ChatGPT/Claude-style web interface for **NVIDIA Nemotron 3.5 Super** (`nvidia/nemotron-3.5-super-vl-120b-a12b`) and **Nemotron 3 Ultra** (`nvidia/nemotron-3-ultra-550b-a55b`).

## Separate Infrastructure (existing projects untouched)
- **Supabase project:** `nemotron-studio` (`lwlqaecpjhekhyvthbjv`, region `ap-south-1`) — separate from `maths-test-prep`
- **Tables (all with strict RLS):** `public.chats`, `public.messages`, `public.user_settings`
- **Vercel target:** create/deploy as its own separate project **`nemotron-studio`** — do not touch `dharmesh-indexlab`

## Auth & Guest Mode
- **Email + Password (Log in / Sign up):** Powered by Supabase Auth; chats, messages, memory, and plugin toggles sync privately across devices under RLS (`(select auth.uid()) = user_id`).
- **Continue as Guest:** Attempts Supabase Anonymous Sign-In first for isolated cloud storage; if anonymous sign-in is disabled in the Supabase Auth dashboard, it automatically falls back to isolated browser-local storage (`localStorage`).
- To give guests cloud-synced storage too, enable **Anonymous Sign-Ins** in **Supabase Dashboard → Authentication → Providers / Settings**.

## Environment Variables on Vercel
Add these in your **`nemotron-studio`** Vercel project (**Settings → Environment Variables**):
- `NVIDIA_API_KEY` — your NVIDIA API key (keep secret, server-side only)
- `SUPABASE_URL` — `https://lwlqaecpjhekhyvthbjv.supabase.co`
- `SUPABASE_PUBLISHABLE_KEY` — `sb_publishable_E01xRPoopNfjoCYIdz7Hwg_GADSrLCG`

## Deploy Options
1. **Via Vercel CLI (fastest):**
   ```powershell
   npm i -g vercel
   cd "C:\Users\lenovo\.gemini\antigravity\scratch\nemotron-studio-web"
   vercel login
   vercel link --project nemotron-studio
   vercel env add NVIDIA_API_KEY production
   vercel --prod
   ```
2. **Via GitHub + Vercel Dashboard:** Push this folder to a new GitHub repo and import it into Vercel as **`nemotron-studio`**.

## Roadmap (next)
- Add `qwen/qwen4-35b-a3b` and full dynamic NVIDIA model catalog.
