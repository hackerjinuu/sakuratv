'use client';
// Moved verbatim from app/public-profile/page.js.

const EmptyState = ({ message, className = '' }) => (<div className={`flex items-center justify-center rounded-xl border-2 border-dashed border-gray-700/50 p-6 text-center text-gray-500 ${className}`}><p className="text-sm">{message}</p></div>);

export { EmptyState };
