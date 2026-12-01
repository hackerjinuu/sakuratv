'use client';
// Moved verbatim from app/voice-artist/page.js.

// Skeleton Loader
const SkeletonLoader = ({ className }) => (
  <div className={`bg-gray-800/50 animate-pulse rounded-lg ${className}`}></div>
);

export { SkeletonLoader };
