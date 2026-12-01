# SakuraTV 🌸

**SakuraTV** is an anime streaming and community website. Browse ~21,000
anime, search with filters, keep a watchlist and favorites, comment on
episodes, write reviews, earn badges and follow anime news, all in a fast,
dark, mobile-friendly interface.

This repository is the **website (frontend)**, built with Next.js.

> Backend API (Express + MongoDB): **[hackerjinuu/sakuratv-backend](https://github.com/hackerjinuu/sakuratv-backend)**

![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/tests-Vitest-6E9F18?logo=vitest&logoColor=white)

---

## Contents

- [Features](#features)
- [Pages](#pages)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [How login works](#how-login-works)
- [Testing](#testing)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

---

## Features

- **Huge catalogue**: ~21,000 anime with posters, synopses, genres, scores, characters and voice actors, synced from AniList every 6 hours
- **Real episode names** for popular shows (Naruto, Bleach, Frieren, Jujutsu Kaisen, One Piece, ...)
- **Search and filters**: genre, type, status, year and score, with sorting and grid/list views
- **Watch page**: episode list, video player, comments and replies, episode votes, recommendations
- **Your lists**: watchlist, favorites and watch history
- **Rewards**: XP, levels, badges and name tags
- **Community**: live anime news, site updates and featured members
- **Profiles**: your own profile and public profiles of other users
- **Help center**: FAQ and support tickets
- **Share button**: share any anime or episode (native share on phones, copy link on desktop)
- **Skeleton loading** on every page, so content never jumps around
- **Secure accounts**: email verification, password reset, change password and "log out on all devices"

---

## Pages

| Route | Page |
|---|---|
| `/` | Home: trending, popular, top rated, recently updated |
| `/Search` | Search with filters |
| `/anime-detail?id=` | Anime details |
| `/watch?id=&ep=` | Watch an episode |
| `/voice-artist` | Voice actors and their roles |
| `/community` | News and site updates |
| `/my-profile` | Your profile, lists, rewards and **Security** settings |
| `/public-profile?username=` | Someone else's profile |
| `/help` | FAQ and support tickets |
| `/forgot-password`, `/reset-password`, `/verify-email` | Account emails |
| `/coming` | Features coming soon |
| `/admin` | Admin panel (served by the backend) |

---

## Tech stack

| Area | Used |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack) |
| UI | React 19, Tailwind CSS 4, Radix UI, lucide-react icons, Framer Motion |
| State | Zustand |
| Tests | Vitest + React Testing Library |

---

## Getting started

### Requirements

- **Node.js 20 or newer**
- The **[SakuraTV backend](https://github.com/hackerjinuu/sakuratv-backend)** running (by default on `http://localhost:3001`)

### Install and run

```bash
git clone https://github.com/hackerjinuu/sakuratv.git
cd sakuratv
npm install
```

Create a file called `.env.local`:

```env
NEXT_PUBLIC_API_URL=/api
BACKEND_ORIGIN=http://localhost:3001
```

Start the site:

```bash
npm run dev
```

Open **http://localhost:3000**.

> If the site shows no anime, the backend's database is empty. Run the
> backend's [data import](https://github.com/hackerjinuu/sakuratv-backend#loading-anime-data).

---

## Configuration

| Variable | Default | Description |
|---|---|---|
| `BACKEND_ORIGIN` | `http://localhost:3001` | Where the backend runs. `/api/*`, `/uploads/*` and `/admin` on this site are forwarded there |
| `NEXT_PUBLIC_API_URL` | `/api` | Where the browser sends API requests. Keep `/api` so login cookies are first-party |

Both go in `.env.local`, which is never committed.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run lint` | ESLint |
| `npm test` | Run the tests once |
| `npm run test:watch` | Run the tests on every change |

---

## Project structure

```
sakuratv/
├── app/                   One folder per page (Next.js App Router)
│   ├── page.js            Home
│   ├── Search/  watch/  anime-detail/  my-profile/  ...
│   ├── forgot-password/  reset-password/  verify-email/
│   └── layout.js          Root layout
├── components/
│   ├── <page>/            Components used by one page (home/, watch/, search/, ...)
│   ├── account/           Shared layout for the account pages
│   ├── ui/                Base UI components (buttons, dialogs, menus)
│   ├── Header.jsx  Footer.jsx  AnimeCard.jsx  Skeletons.jsx  ShareButton.jsx
├── lib/
│   ├── api.js             fetch wrapper: cookies, CSRF header, session refresh
│   ├── profileStore.js    Logged-in user state (Zustand)
│   ├── config.js          API address
│   └── share.js           Share links
├── tests/                 Vitest tests
├── public/                Static files
└── next.config.mjs        API forwarding (rewrites) and image domains
```

---

## How login works

- The backend stores the session in **httpOnly cookies**. Page JavaScript
  can't read them, so a malicious script can't steal a login.
- The site forwards `/api` to the backend (see `next.config.mjs`), so the
  cookies belong to the site itself and work in browsers that block
  third-party cookies.
- `lib/api.js` adds the **CSRF token** to every request that changes data,
  and quietly renews the 15-minute session when it expires.
- Browser storage only remembers *whether* you're logged in and your public
  profile, never a password or token.

Use `authFetch` or `apiJson` from `lib/api.js` for any new API call:

```js
import { apiJson } from '@/lib/api';

const data = await apiJson('/user/watchlist', {
  method: 'POST',
  body: JSON.stringify({ animeId }),
});
```

---

## Testing

```bash
npm test
```

Tests cover the user store and login state, shared components and the search
filters.

---

## Deployment

1. Deploy the [backend](https://github.com/hackerjinuu/sakuratv-backend#deployment) first, over HTTPS.
2. Deploy this site (e.g. Vercel) with `BACKEND_ORIGIN` set to the backend's address and `NEXT_PUBLIC_API_URL=/api`.
3. In the backend, set `FRONTEND_URL` and `CORS_ORIGINS` to this site's address.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| No anime on the home page | Start the backend and import data |
| Login works but you're logged out on refresh | Keep `NEXT_PUBLIC_API_URL=/api` and set `BACKEND_ORIGIN`, then restart `npm run dev` |
| "Security check failed" | Refresh the page |
| Images don't load | Add the image host to `images.remotePatterns` in `next.config.mjs` |
| Strange build errors | Delete `.next` and `node_modules`, then `npm install` |

---

## Security

Please report security problems privately. See [SECURITY.md](SECURITY.md).

## Credits

Anime data from [AniList](https://anilist.co) and episode titles from
[Kitsu](https://kitsu.io). SakuraTV is a fan project and is not affiliated
with them.
