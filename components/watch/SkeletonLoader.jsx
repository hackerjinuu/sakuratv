'use client';
// Moved verbatim from app/watch/page.js.

// --- NEW: Skeleton Loaders for better UX ---
const SkeletonLoader = ({ className }) => <div className={`bg-gray-800/50 animate-pulse rounded-lg ${className}`}></div>;

export { SkeletonLoader };
