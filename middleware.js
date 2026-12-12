import { NextResponse } from 'next/server';

/**
 * Old and hand-typed addresses that should land on a real page.
 * The search page lives at /search; /Search (the old address) and common
 * guesses like /profile and /watchlist redirect to the right place.
 * The comparison is exact (case-sensitive), so /search itself never redirects.
 */
const REDIRECTS = {
  '/Search': { path: '/search' },
  '/SEARCH': { path: '/search' },
  '/register': { path: '/signup' },
  '/profile': { path: '/my-profile' },
  '/watchlist': { path: '/my-profile', hash: 'watchlist' },
  '/favorites': { path: '/my-profile', hash: 'favorites' },
};

export function middleware(request) {
  const target = REDIRECTS[request.nextUrl.pathname];
  if (!target) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = target.path;
  if (target.hash) url.hash = target.hash;
  return NextResponse.redirect(url, 308);
}

export const config = {
  matcher: ['/Search', '/SEARCH', '/register', '/profile', '/watchlist', '/favorites'],
};
