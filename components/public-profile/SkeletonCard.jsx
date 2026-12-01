'use client';
// Moved verbatim from app/public-profile/page.js.
import { Skeleton } from './Skeleton';

const SkeletonCard = () => (<div className="rounded-xl overflow-hidden bg-[#18181B] border border-gray-700/30"><Skeleton className="w-full aspect-[2/3]" /><div className="p-4"><Skeleton className="h-5 w-3/4 mb-3" /><Skeleton className="h-4 w-1/2" /></div></div>);

export { SkeletonCard };
