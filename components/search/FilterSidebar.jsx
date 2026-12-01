'use client';
// Moved verbatim from app/Search/page.js.
import { useRef } from 'react';
import { Search, X } from 'lucide-react';
import { useClickOutside } from './shared';
import { FilterSection } from './FilterSection';
import { LoadingSpinner } from './LoadingSpinner';
import { GenreTag } from './GenreTag';
import { SkeletonTags } from '@/components/Skeletons';

const FilterSidebar = ({ filters, dispatchFilters, genres, animeGenres, onSearch, isLoading, isMobileOpen, setMobileOpen }) => {
  const sidebarRef = useRef(null);
  useClickOutside(sidebarRef, () => { if (isMobileOpen) setMobileOpen(false); });
  // A plain element, not a component defined inside this one: an inner component
  // gets a new identity on every render, so React re-created every input (search
  // and year boxes lost focus after each keystroke, the score slider stopped
  // mid-drag, and "Show all" genres snapped shut).
  const filterContent = (
    <>
      <div className="hidden lg:block">
        <FilterSection title="Search">
            <div className="relative">
                <input 
                    type="text" 
                    placeholder="Search anime..." 
                    value={filters.searchTerm} 
                    onChange={(e) => dispatchFilters({ type: 'SET_SEARCH_TERM', payload: e.target.value })} 
                    className="w-full bg-gray-800/50 border border-gray-600 rounded-lg py-3 px-4 pr-10 focus:outline-none focus:ring-2 focus:ring-[#E50914] text-white" 
                />
                <button 
                    onClick={onSearch} 
                    disabled={isLoading} 
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 hover:bg-gray-700 rounded-lg disabled:opacity-50"
                >
                    {isLoading ? <LoadingSpinner size="sm" /> : <Search className="w-4 h-4 text-gray-400" />}
                </button>
            </div>
        </FilterSection>
      </div>
      <FilterSection title="Type"><div className="flex flex-wrap gap-2">{['All', 'TV', 'TV Short', 'Movie', 'OVA', 'ONA', 'Special'].map(type => <button key={type} onClick={() => dispatchFilters({ type: 'SET_TYPE', payload: type })} className={`px-3 py-2 text-sm rounded-lg transition-colors ${filters.type === type ? 'bg-[#E50914] text-white' : 'bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 border border-gray-600'}`}>{type}</button>)}</div></FilterSection>
      <FilterSection title="Status"><div className="flex flex-wrap gap-2">{['All', 'Finished Airing', 'Currently Airing', 'Not yet aired'].map(status => <button key={status} onClick={() => dispatchFilters({ type: 'SET_STATUS', payload: status })} className={`px-3 py-2 text-sm rounded-lg transition-colors ${filters.status === status ? 'bg-[#E50914] text-white' : 'bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 border border-gray-600'}`}>{status}</button>)}</div></FilterSection>
      <div className="hidden lg:block"><FilterSection title="Anime Genre"><div className="flex flex-wrap gap-2">{['All', ...animeGenres].map(genre => <button key={genre} onClick={() => dispatchFilters({ type: 'SET_ANIME_GENRE', payload: genre })} className={`px-3 py-2 text-sm rounded-lg transition-colors ${filters.anime_genre === genre ? 'bg-[#E50914] text-white' : 'bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 border border-gray-600'}`}>{genre}</button>)}{animeGenres.length === 0 && <SkeletonTags count={6} />}</div></FilterSection></div>
      <FilterSection title="Year"><input type="number" placeholder="e.g. 2024" min="1960" max={new Date().getFullYear() + 1} value={filters.year} onChange={(e) => dispatchFilters({ type: 'SET_YEAR', payload: e.target.value })} className="w-full bg-gray-800/50 border border-gray-600 rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-[#E50914] text-white" /></FilterSection>
      <FilterSection title="Minimum Score"><div className="space-y-2"><input type="range" min="0" max="10" step="0.1" value={filters.score} onChange={(e) => dispatchFilters({ type: 'SET_SCORE', payload: parseFloat(e.target.value) })} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-[#E50914]" /><div className="flex justify-between text-sm text-gray-400"><span>0</span><span className="font-semibold text-white">{filters.score.toFixed(1)}</span><span>10</span></div></div></FilterSection>
      <div className="hidden lg:block"><FilterSection title="Genres"><div className="space-y-3">{genres.length === 0 && <SkeletonTags count={12} />}<div className="flex flex-wrap gap-2">{genres.slice(0, 20).map(({ name }) => <GenreTag key={name} genre={name} isSelected={filters.genres.includes(name)} onClick={() => dispatchFilters({ type: 'TOGGLE_GENRE', payload: name })} />)}</div>{genres.length > 20 && <details className="group"><summary className="cursor-pointer text-[#E50914] hover:text-red-400 text-sm">Show all ({genres.length - 20} more)</summary><div className="flex flex-wrap gap-2 mt-3">{genres.slice(20).map(({ name }) => <GenreTag key={name} genre={name} isSelected={filters.genres.includes(name)} onClick={() => dispatchFilters({ type: 'TOGGLE_GENRE', payload: name })} />)}</div></details>}</div></FilterSection></div>
      <div className="pt-4"><button onClick={() => dispatchFilters({ type: 'CLEAR_FILTERS' })} className="w-full px-4 py-2 bg-gray-700/50 hover:bg-gray-600/50 text-gray-300 rounded-lg border border-gray-600">Clear All Filters</button></div>
    </>
  );
  return (
    <>
      <aside className="hidden lg:block w-full lg:w-80 flex-shrink-0"><div className="bg-[#18181B] rounded-xl border border-gray-700/50 sticky top-24"><div className="p-4 border-b border-gray-700/50"><h2 className="font-bold text-white text-xl">Filters</h2></div><div className="p-4 space-y-0">{filterContent}</div></div></aside>
      <div className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] lg:hidden transition-opacity ${isMobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} role="dialog" aria-modal="true" aria-hidden={!isMobileOpen}>
        <div ref={sidebarRef} className={`absolute top-0 left-0 h-full w-full max-w-sm bg-[#18181B] border-r border-gray-700/50 flex flex-col transition-transform duration-300 ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="p-4 border-b border-gray-700/50 flex items-center justify-between flex-shrink-0"><h2 className="font-bold text-white text-xl">Filters</h2><button onClick={() => setMobileOpen(false)} className="p-2 hover:bg-gray-700/50 rounded-full"><X className="w-5 h-5" /></button></div>
          <div className="flex-1 overflow-y-auto p-4 space-y-0 custom-scrollbar">{filterContent}</div>
          <div className="p-4 border-t border-gray-700/50 flex-shrink-0"><button onClick={() => setMobileOpen(false)} className="w-full px-4 py-3 bg-[#E50914] hover:bg-red-700 text-white rounded-lg font-medium">View Results</button></div>
        </div>
      </div>
    </>
  );
};

export { FilterSidebar };
