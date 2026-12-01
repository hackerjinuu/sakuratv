'use client';
// Moved verbatim from app/watch/page.js.
import { SkeletonLoader } from './SkeletonLoader';

const PageSkeletonLoader = () => (
  <div className="container mx-auto px-4 py-4">
    <div className="flex flex-col md:flex-row gap-6 md:gap-8 mb-6">
        <SkeletonLoader className="mx-auto md:mx-0 w-48 md:w-52 lg:w-60 h-72 md:h-80 lg:h-96 flex-shrink-0 rounded-xl" />
        <div className="flex-1">
            <SkeletonLoader className="h-5 w-48 mb-3" />
            <SkeletonLoader className="h-10 w-3/4 mb-4" />
            <div className="flex flex-wrap gap-2 mb-6">
                <SkeletonLoader className="h-6 w-20 rounded-full" /><SkeletonLoader className="h-6 w-16 rounded-full" /><SkeletonLoader className="h-6 w-24 rounded-full" />
            </div>
            <SkeletonLoader className="h-24 w-full mb-6" />
            <div className="flex gap-3">
                <SkeletonLoader className="h-12 flex-1 sm:w-40" /><SkeletonLoader className="h-12 w-12" />
            </div>
        </div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 xl:col-span-9">
            <SkeletonLoader className="aspect-video w-full mb-6" />
            <SkeletonLoader className="h-60 w-full" />
        </div>
        <div className="lg:col-span-4 xl:col-span-3 space-y-6">
            <SkeletonLoader className="h-36 w-full" />
            <SkeletonLoader className="h-96 w-full" />
        </div>
    </div>
  </div>
);

export { PageSkeletonLoader };
