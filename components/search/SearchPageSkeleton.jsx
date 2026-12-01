'use client';
// Moved verbatim from app/Search/page.js.
import Header from '@/components/Header';
import { Skeleton } from './Skeleton';
import { SkeletonCard } from './SkeletonCard';

// This is the loading skeleton that will be shown during the initial server render
const SearchPageSkeleton = () => (
    <div className="bg-[#0B0B0B] min-h-screen overflow-x-hidden">
        <Header />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex flex-col lg:flex-row gap-8">
                <div className="w-full lg:w-80 flex-shrink-0">
                    <div className="bg-[#18181B] rounded-xl border border-gray-700/50 p-4">
                        <Skeleton className="h-6 w-24 mb-4" />
                        <div className="space-y-4">
                            {[...Array(5)].map((_, i) => <div key={i}><Skeleton className="h-4 w-20 mb-2" /><Skeleton className="h-10 w-full" /></div>)}
                        </div>
                    </div>
                </div>
                <div className="flex-1">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                        {[...Array(20)].map((_, i) => <SkeletonCard key={i} />)}
                    </div>
                </div>
            </div>
        </div>
    </div>
);

export { SearchPageSkeleton };
