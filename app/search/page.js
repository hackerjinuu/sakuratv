"use client";
import { useState, useEffect, useMemo, useCallback, useReducer, useRef, Suspense } from 'react';
import { Search } from 'lucide-react';
import Header from '@/components/Header';
import { useSearchParams, useRouter } from 'next/navigation';
import { ErrorComponent, EmptyStateComponent } from '@/components/StatusComponents';
import { apiService, filterReducer, useDebounce, useProfileStore } from '@/components/search/shared';
import { Toast } from '@/components/search/Toast';
import { LoadingSpinner } from '@/components/search/LoadingSpinner';
import { FilterSidebar } from '@/components/search/FilterSidebar';
import { SortOption } from '@/components/search/SortOption';
import { ViewToggle } from '@/components/search/ViewToggle';
import { MobileGenreFilters } from '@/components/search/MobileGenreFilters';
import { SkeletonCard } from '@/components/search/SkeletonCard';
import { AnimeCard } from '@/components/search/AnimeCard';
import { Pagination } from '@/components/search/Pagination';
import { MobileAnimePopup } from '@/components/search/MobileAnimePopup';
import { SearchPageSkeleton } from '@/components/search/SearchPageSkeleton';

// This component contains the original page logic that uses `useSearchParams`
function SearchPageContent() {
  const [animeList, setAnimeList] = useState([]);
  const [genres, setGenres] = useState([]);
  const [animeGenres, setAnimeGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();
  const [selectedAnimeForMobile, setSelectedAnimeForMobile] = useState(null);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  
  const searchParams = useSearchParams();
  const initialSearchTerm = searchParams.get('search') || searchParams.get('q') || '';

  // Links such as /search?type=Movie or /search?status=Currently Airing (footer)
  // open with that filter already applied.
  const [filters, dispatchFilters] = useReducer(filterReducer, {
      searchTerm: initialSearchTerm,
      type: searchParams.get('type') || 'All',
      status: searchParams.get('status') || 'All',
      genres: searchParams.getAll('genre'),
      anime_genre: 'All',
      score: 0,
      year: searchParams.get('year') || ''
    });
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, totalResults: 0 });
  const [sortBy, setSortBy] = useState('popularity');
  const [view, setView] = useState('grid');
  const { toast, dismissToast, favorites, watchlist, toggleFavorites, toggleWatchlist } = useProfileStore();
  const debouncedSearchTerm = useDebounce(filters.searchTerm, 500);

  // A new search from the header (Enter) while already on this page changes the
  // address but not the page, so copy the new ?q= into the search box.
  useEffect(() => {
    dispatchFilters({ type: 'SET_SEARCH_TERM', payload: initialSearchTerm });
  }, [initialSearchTerm]);

  const request = useCallback(async (url, options = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiService.request(url, options);
      return response;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Typing a year or dragging the score slider waits for a pause before searching.
  const debouncedYear = useDebounce(filters.year, 600);
  const debouncedScore = useDebounce(filters.score, 400);
  const latestRequest = useRef(0);

  const fetchAnime = useCallback(async (page = 1, searchTerm = '') => {
    const requestId = ++latestRequest.current;
    try {
      // One endpoint for everything: /anime/search applies every filter and the
      // chosen sort. (The old code switched to the plain list endpoints when only
      // some filters were set, so Year and Anime Genre were ignored on their own,
      // and sorting was ignored whenever any filter was set.)
      const params = new URLSearchParams({ page: page.toString(), limit: '20', sort: sortBy });
      if (searchTerm) params.append('q', searchTerm);
      if (filters.type !== 'All') params.append('type', filters.type);
      if (filters.status !== 'All') params.append('status', filters.status);
      filters.genres.forEach(genre => params.append('genre', genre));
      if (filters.anime_genre !== 'All') params.append('anime_genre', filters.anime_genre);
      const score = Number(debouncedScore) || 0;
      if (score > 0) params.append('score', score.toFixed(1));
      if (/^\d{4}$/.test(String(debouncedYear))) params.append('year', debouncedYear); // only complete years
      const data = await request(`/anime/search?${params.toString()}`);
      if (requestId !== latestRequest.current) return; // a newer search has started; drop this result
      if (data.success) {
        setAnimeList(data.results || []);
        setPagination(data.pagination || { currentPage: page, totalPages: 1, totalResults: 0 });
      } else {
        setAnimeList([]);
        setPagination({ currentPage: 1, totalPages: 1, totalResults: 0 });
      }
    } catch (err) { console.error('Error fetching anime:', err); } 
  }, [request, filters.type, filters.status, filters.genres, filters.anime_genre, debouncedScore, debouncedYear, sortBy]);

  const fetchMeta = useCallback(async () => {
    try {
      const [genresData, animeGenresData] = await Promise.all([
        request('/anime/genres'),
        request('/anime/anime-genres')
      ]);
      if (genresData.success) setGenres(genresData.results || []);
      if (animeGenresData.success) setAnimeGenres(animeGenresData.results || []);
    } catch (err) { console.error('Error fetching meta:', err); }
  }, [request]);

  useEffect(() => { fetchMeta(); }, [fetchMeta]);
  useEffect(() => { fetchAnime(1, debouncedSearchTerm); }, [debouncedSearchTerm, fetchAnime]);

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, currentPage: page }));
    fetchAnime(page, filters.searchTerm);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnimeClick = (anime) => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) setSelectedAnimeForMobile(anime);
    else if (anime?._id) router.push(`/anime-detail?id=${anime._id}`);
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.searchTerm.trim()) count++;
    if (filters.type !== 'All') count++;
    if (filters.status !== 'All') count++;
    if (filters.genres.length > 0) count++;
    if (filters.anime_genre !== 'All') count++;
    if (filters.score > 0) count++;
    if (filters.year) count++;
    return count;
  }, [filters]);

  useEffect(() => {
    if (isMobileFilterOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isMobileFilterOpen]);

  return (
    <div className="bg-[#0B0B0B] min-h-screen text-gray-300 overflow-x-hidden">
      <style jsx global>{`
        * { box-sizing: border-box; } body { background-color: #0B0B0B; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; } .custom-scrollbar::-webkit-scrollbar-track { background: #2d2d2d; border-radius: 10px; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #555; border-radius: 10px; } .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #777; }
        .line-clamp-1, .line-clamp-2, .line-clamp-4 { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; } .line-clamp-1 { -webkit-line-clamp: 1; } .line-clamp-2 { -webkit-line-clamp: 2; } .line-clamp-4 { -webkit-line-clamp: 4; }
        .no-scrollbar::-webkit-scrollbar { display: none; } .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } } .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
        @keyframes slide-up-fade { from { opacity: 0; transform: translateY(40px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } } @media (max-width: 640px) { @keyframes slide-up-fade { from { opacity: 0; transform: translateY(100%); } to { opacity: 1; transform: translateY(0); } } } .animate-slide-up-fade { animation: slide-up-fade 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>
      
      {toast && <Toast key={toast.id} message={toast.message} type={toast.type} onDismiss={dismissToast} />}
      <Header />

      {/* Mobile-only Search Bar */}
      <div className="py-6 lg:hidden">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mx-auto">
            <div className="relative">
              <input
                type="text"
                placeholder="Search for anime..."
                value={filters.searchTerm}
                onChange={(e) => dispatchFilters({ type: 'SET_SEARCH_TERM', payload: e.target.value })}
                className="w-full bg-gray-800/50 border border-gray-600 rounded-lg py-3 px-4 pr-12 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent transition-all"
              />
              <button 
                onClick={() => fetchAnime(1, filters.searchTerm)} 
                disabled={loading}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 hover:bg-gray-700/50 rounded-lg disabled:opacity-50 transition-colors"
              >
                {loading ? <LoadingSpinner size="sm" /> : <Search className="w-4 h-4 text-gray-400" />}
              </button>
            </div>
            {filters.searchTerm && (
              <p className="text-sm text-gray-400 mt-2 text-center">
                Searching for: <span className="text-[#E50914] font-medium">&quot;{filters.searchTerm}&quot;</span>
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <FilterSidebar filters={filters} dispatchFilters={dispatchFilters} genres={genres} animeGenres={animeGenres} onSearch={() => fetchAnime(1, filters.searchTerm)} isLoading={loading} isMobileOpen={isMobileFilterOpen} setMobileOpen={setIsMobileFilterOpen} />
          <main className="flex-1 min-w-0" aria-live="polite">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-white mb-2">
                  Browse Anime
                  {activeFiltersCount > 0 && <span className="ml-3 px-2 py-1 bg-[#E50914]/20 text-[#E50914] text-sm rounded-full">{activeFiltersCount} filter{activeFiltersCount > 1 ? 's' : ''} active</span>}
                </h1>
                {pagination.totalResults > 0 && <p className="text-gray-400">{pagination.totalResults.toLocaleString()} Anime found</p>}
              </div>
              <div className="flex items-center gap-2 self-stretch w-full sm:w-auto">
                <button onClick={() => setIsMobileFilterOpen(true)} className="lg:hidden flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2 bg-gray-800/50 border border-gray-600 rounded-lg text-sm font-medium text-gray-300 hover:bg-gray-700/50 relative" aria-label="Open filters">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18M7 12h10M11 20h2" /></svg>
                  <span>Filters</span>
                  {activeFiltersCount > 0 && <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#E50914] text-xs font-bold text-white">{activeFiltersCount}</span>}
                </button>
                <div className="hidden sm:flex items-center gap-2">
                  <span className="text-sm text-gray-400 hidden sm:block">Sort by:</span>
                  <div className="flex flex-wrap gap-2">
                    <SortOption value="trending" label="Trending" currentSort={sortBy} onSortChange={setSortBy} />
                    <SortOption value="popularity" label="Popular" currentSort={sortBy} onSortChange={setSortBy} />
                    <SortOption value="score" label="Top Rated" currentSort={sortBy} onSortChange={setSortBy} />
                    <SortOption value="latest" label="Latest" currentSort={sortBy} onSortChange={setSortBy} />
                  </div>
                </div>
                <ViewToggle view={view} setView={setView} />
              </div>
            </div>
            <div className="block lg:hidden">
              <MobileGenreFilters filters={filters} dispatchFilters={dispatchFilters} genres={genres} animeGenres={animeGenres} />
            </div>
            {error && <div className="py-8"><ErrorComponent message={error} onRetry={() => fetchAnime(pagination.currentPage, filters.searchTerm)} /></div>}
            {loading && <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-6">{[...Array(20)].map((_, i) => <SkeletonCard key={i} />)}</div>}
            {!loading && !error && (
              <>
                {animeList.length > 0 ? (
                  <><div className={`grid gap-6 ${view === 'grid' ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5' : 'grid-cols-1 md:grid-cols-2'}`}>{animeList.map(anime => <AnimeCard key={anime._id} anime={anime} onAnimeClick={handleAnimeClick} isFavorited={favorites.includes(anime._id)} isWatchlisted={watchlist.includes(anime._id)} onToggleFavorite={toggleFavorites} onToggleWatchlist={toggleWatchlist} />)}</div><Pagination currentPage={pagination.currentPage} totalPages={pagination.totalPages} totalResults={pagination.totalResults} onPageChange={handlePageChange} /></>
                ) : (
                  <div className="py-8">
                    <EmptyStateComponent
                      title="No Anime Found"
                      message="We couldn't find any anime matching your criteria."
                      actionText="Clear All Filters"
                      onAction={() => dispatchFilters({ type: 'CLEAR_FILTERS' })}
                    />
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
      {selectedAnimeForMobile && <MobileAnimePopup anime={selectedAnimeForMobile} onClose={() => setSelectedAnimeForMobile(null)} onWatchNow={() => { if (selectedAnimeForMobile?._id) router.push(`/anime-detail?id=${selectedAnimeForMobile._id}`); setSelectedAnimeForMobile(null); }} />}
    </div>
  );
}

// This new component is the page's entry point.
// It wraps the client component in a Suspense boundary.
const AnimeListPage = () => (
    <Suspense fallback={<SearchPageSkeleton />}>
        <SearchPageContent />
    </Suspense>
);

export default AnimeListPage;
