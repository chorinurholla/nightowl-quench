# NightOwl — Quench Nightlife Reservation System

A nightclub reservation system built for Quench Nightlife, Abeokuta. Solves the promoter (PRO) attribution problem with transparent commission tracking and decay-based incentives.

## Routes

| Route | Interface | Who uses it |
|-------|-----------|-------------|
| `/` | Landing page | Links to all three interfaces |
| `/book` | Customer Booking | Guests reserving tables |
| `/pro` | PRO Dashboard | Promoters tracking referrals & commissions |
| `/venue` | Floor Manager | Venue staff managing tonight's operations |

## Tech Stack

- **Frontend**: Next.js 14 (App Router) + React 18
- **Database**: Supabase (PostgreSQL)
- **Styling**: Inline styles with Dark Luxe design system
- **Fonts**: Cormorant Garamond (display) + Outfit (body)

## Setup

### 1. Database
Run `supabase_schema.sql` in your Supabase SQL Editor. This creates all 12 tables, functions, views, RLS policies, and seeds Quench venue data (35 tables).

### 2. Environment Variables
Create `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Run Locally
```bash
npm install
npm run dev
```
Open http://localhost:3000

## Deploy to Vercel

### Option A: GitHub → Vercel (Recommended)
1. Push this folder to a GitHub repo
2. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
3. Add environment variables in Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy

### Option B: Vercel CLI
```bash
npm i -g vercel
vercel login
vercel --prod
# Add env vars when prompted
```

## Deploy to Netlify

1. Push to GitHub
2. Go to [netlify.com](https://netlify.com) → New site from Git
3. Build settings:
   - Build command: `npm run build`
   - Publish directory: `.next`
4. Add environment variables in site settings
5. Deploy

## Key Features

### Attribution Engine
- **PRO-New**: Full commission (7-10%) for genuinely new customers
- **PRO-Returning**: Decaying commission over 6 visits (10% → 7% → 5% → 3% → 2% → 0%)
- **Direct**: Zero commission — incentivized with 2x loyalty points
- **Walk-in**: Phone lookup checks for recent PRO referral clicks

### Commission Decay Schedule
| Visit | Rate | Rationale |
|-------|------|-----------|
| 1st | 10% | Full acquisition reward |
| 2nd | 7% | Still earning |
| 3rd | 5% | Decaying |
| 4th | 3% | Near expiry |
| 5th | 2% | Final credit |
| 6th+ | 0% | Customer is now "organic" |

### OTP Verification
Currently logs OTP to browser console for testing. For production, integrate:
- WhatsApp Business API (Twilio/360dialog)
- Termii SMS for Nigerian numbers

## Project Structure
```
nightowl-app/
├── app/
│   ├── layout.js          # Root layout + fonts
│   ├── globals.css         # Dark Luxe design tokens
│   ├── page.js             # Landing page
│   ├── book/page.js        # Customer booking (908 lines)
│   ├── pro/page.js         # PRO dashboard (544 lines)
│   └── venue/page.js       # Venue dashboard (818 lines)
├── lib/
│   └── supabase.js         # Shared Supabase REST client
├── .env.local              # Environment variables
├── package.json
└── next.config.js
```
