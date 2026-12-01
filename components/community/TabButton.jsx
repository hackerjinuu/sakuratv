'use client';
// Moved verbatim from app/community/page.js.

const TabButton = ({ active, onClick, icon, label, count }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-3 rounded-xl font-medium transition-all duration-300 whitespace-nowrap ${
      active
        ? 'bg-[#E50914] text-white shadow-lg shadow-red-500/25 transform scale-105'
        : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700/80 hover:text-white border border-gray-600/50'
    }`}
  >
    {icon}
    <span>{label}</span>
    {count !== undefined && (
      <span className={`px-2 py-0.5 rounded-full text-xs ${
        active ? 'bg-white/20 text-white' : 'bg-[#E50914]/20 text-[#E50914]'
      }`}>
        {count}
      </span>
    )}
  </button>
);

export { TabButton };
