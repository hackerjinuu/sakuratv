'use client';
// Moved verbatim from app/community/page.js.
import { Search, ChevronDown } from 'lucide-react';

const SearchAndFilter = ({ searchTerm, onSearchChange, filterOptions, activeFilter, onFilterChange }) => (
  <div className="flex flex-col sm:flex-row gap-4 mb-8">
    <div className="relative flex-1">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
      <input
        type="text"
        placeholder="Search community content..."
        value={searchTerm}
        onChange={(e) => onSearchChange(e.target.value)}
        className="w-full pl-10 pr-4 py-3 bg-gray-800/80 border border-gray-600/50 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent transition-all"
      />
    </div>
    <div className="relative">
      <select
        value={activeFilter}
        onChange={(e) => onFilterChange(e.target.value)}
        className="appearance-none bg-gray-800/80 border border-gray-600/50 rounded-xl px-4 py-3 pr-10 text-white focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent transition-all cursor-pointer"
      >
        {filterOptions.map(option => (
          <option key={option.value} value={option.value} className="bg-gray-800 text-white">
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
    </div>
  </div>
);

export { SearchAndFilter };
