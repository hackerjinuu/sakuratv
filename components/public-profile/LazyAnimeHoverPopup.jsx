'use client';
// Moved verbatim from app/public-profile/page.js.
import dynamic from 'next/dynamic';
import { AnimeHoverPopup } from './AnimeHoverPopup';
import { Skeleton } from './Skeleton';

const LazyAnimeHoverPopup = dynamic(() => Promise.resolve(AnimeHoverPopup), {
    loading: () => <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4"><Skeleton className="h-40 w-full" /></div>,
    ssr: false,
});

export { LazyAnimeHoverPopup };
