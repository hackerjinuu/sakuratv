'use client';
// Moved verbatim from app/public-profile/page.js.

const ActivitySkeleton = () => (<li className="flex items-start space-x-3 py-4 animate-pulse"><div className="w-8 h-8 rounded-full bg-gray-700/50 mt-1 flex-shrink-0"></div><div className="w-full"><div className="h-4 bg-gray-700/50 rounded w-5/6"></div><div className="h-3 bg-gray-700/50 rounded w-1/4 mt-2"></div></div></li>);

export { ActivitySkeleton };
