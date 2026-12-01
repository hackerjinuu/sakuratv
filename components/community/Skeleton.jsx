'use client';
// Moved verbatim from app/community/page.js.

// --- UI Components ---
const Skeleton = ({ className }) => (
    <div className={`animate-pulse rounded-md bg-gradient-to-r from-gray-700/30 via-gray-600/30 to-gray-700/30 bg-[length:200%_100%] ${className}`} />
);

export { Skeleton };
