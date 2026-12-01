'use client';
// Moved verbatim from app/anime-detail/page.js.
import { Skeleton } from './Skeleton';

// --- Anime Card Components (Synced with search/page.js) ---
const SkeletonCard = () => (
  <div className="rounded-lg overflow-hidden bg-[#18181B] border border-gray-700/30">
    <Skeleton className="w-full aspect-[2/3]" />
    <div className="p-4"><Skeleton className="h-5 w-3/4 mb-3" /><Skeleton className="h-4 w-1/2 mb-2" /><Skeleton className="h-4 w-2/3" /></div>
  </div>
);

export { SkeletonCard };
