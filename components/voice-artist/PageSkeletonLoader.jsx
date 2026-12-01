'use client';
// Moved verbatim from app/voice-artist/page.js.
import { SkeletonLoader } from './SkeletonLoader';

const PageSkeletonLoader = () => (
  <div className="container mx-auto px-4 py-8">
    <SkeletonLoader className="h-8 w-48 mb-6" />
    <div className="bg-gradient-to-br from-[#18181B] to-[#0f0f0f] border border-gray-800/50 rounded-xl p-6 mb-8">
      <div className="flex flex-col md:flex-row gap-6">
        <SkeletonLoader className="w-32 h-32 rounded-full flex-shrink-0" />
        <div className="flex-1 space-y-4">
          <SkeletonLoader className="h-8 w-64" />
          <SkeletonLoader className="h-6 w-48" />
          <SkeletonLoader className="h-4 w-32" />
        </div>
      </div>
    </div>
    <SkeletonLoader className="h-8 w-64 mb-4" />
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
      {[...Array(12)].map((_, i) => (
        <SkeletonLoader key={i} className="aspect-[2/3]" />
      ))}
    </div>
  </div>
);

export { PageSkeletonLoader };
