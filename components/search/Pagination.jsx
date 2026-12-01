'use client';
// Moved verbatim from app/Search/page.js.

const Pagination = ({ currentPage, totalPages, onPageChange, totalResults }) => {
  const getVisiblePages = () => {
    const delta = 2, range = [], rangeWithDots = [];
    if (totalPages > 1) {
        for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) range.push(i);
        if (currentPage - delta > 2) rangeWithDots.push(1, '...');
        else if (totalPages > 1) rangeWithDots.push(1);
        rangeWithDots.push(...range);
        if (currentPage + delta < totalPages - 1) rangeWithDots.push('...', totalPages);
        else if (currentPage < totalPages && totalPages > 1) rangeWithDots.push(totalPages);
    }
    // Drop repeated page numbers, but keep both '...' gaps (a Set used to
    // collapse them into one, hiding the gap before the last page).
    return rangeWithDots.filter((p, i, arr) => p === '...' || arr.indexOf(p) === i);
  };
  if (totalPages <= 1) return null;
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8" role="navigation">
      <div className="text-sm text-gray-400">showing {Math.min((currentPage - 1) * 20 + 1, totalResults)} to {Math.min(currentPage * 20, totalResults)} of {totalResults}</div>
      <nav className="flex items-center justify-center flex-wrap gap-2">
        <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} className="px-3 py-2 rounded-md bg-gray-800 hover:bg-[#E50914] disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white text-sm">Previous</button>
        {getVisiblePages().map((page, idx) => <button key={idx} onClick={() => typeof page === 'number' && onPageChange(page)} disabled={page === '...'} className={`w-10 h-10 rounded-md text-sm font-medium transition-colors ${currentPage === page ? 'bg-[#E50914] text-white' : page === '...' ? 'text-gray-500 cursor-default' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`}>{page}</button>)}
        <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} className="px-3 py-2 rounded-md bg-gray-800 hover:bg-[#E50914] disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white text-sm">Next</button>
      </nav>
    </div>
  );
};

export { Pagination };
