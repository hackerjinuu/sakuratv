'use client';
// Moved verbatim from app/help/page.js.

// --- NEW Skeleton Components ---
const Skeleton = ({ className }) => (
    <div className={`animate-pulse rounded-md bg-gray-800/80 ${className}`} />
);

export { Skeleton };
