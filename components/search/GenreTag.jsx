'use client';
// Moved verbatim from app/Search/page.js.

const GenreTag = ({ genre, isSelected, onClick }) => (
  <button onClick={() => onClick(genre)} className={`px-3 py-1 text-sm rounded-full border transition-all duration-200 ${isSelected ? 'bg-[#E50914] border-[#E50914] text-white shadow-lg' : 'bg-gray-800/50 border-gray-600 text-gray-300 hover:border-gray-500 hover:bg-gray-700/50'}`} aria-pressed={isSelected}>{genre}</button>
);

export { GenreTag };
