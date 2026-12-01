'use client';
// Moved verbatim from app/Search/page.js.

const LoadingSpinner = ({ size = 'md' }) => {
  const sizeClasses = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };
  return <div className={`animate-spin rounded-full border-2 border-gray-300 border-t-[#E50914] ${sizeClasses[size]}`} role="status" aria-label="loading" />;
};

export { LoadingSpinner };
