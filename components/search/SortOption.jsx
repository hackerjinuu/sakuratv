'use client';
// Moved verbatim from app/Search/page.js.

const SortOption = ({ value, label, currentSort, onSortChange }) => (
  <button onClick={() => onSortChange(value)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${currentSort === value ? 'bg-[#E50914] text-white' : 'bg-gray-800/50 text-gray-300 hover:bg-gray-700/50'}`}>{label}</button>
);

export { SortOption };
