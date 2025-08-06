'use client';
import React, { useState, useMemo, useEffect } from 'react';

// --- Helper Data & Icons (Replace with API calls) ---
const initialAnimeData = [
    { id: 1, title: 'Attack on Titan', image: 'https://placehold.co/400x600/18181B/ffffff?text=Attack+on+Titan', score: 9.1, type: 'TV', status: 'Finished Airing', genre: 'Action, Dark Fantasy, Drama', episodes: 88 },
    { id: 2, title: 'Jujutsu Kaisen', image: 'https://placehold.co/400x600/18181B/ffffff?text=Jujutsu+Kaisen', score: 8.7, type: 'TV', status: 'Currently Airing', genre: 'Action, Supernatural, School', episodes: 47 },
    { id: 3, title: 'Fullmetal Alchemist: Brotherhood', image: 'https://placehold.co/400x600/18181B/ffffff?text=FMA', score: 9.2, type: 'TV', status: 'Finished Airing', genre: 'Action, Adventure, Fantasy', episodes: 64 },
    { id: 4, title: 'Steins;Gate', image: 'https://placehold.co/400x600/18181B/ffffff?text=Steins;Gate', score: 9.1, type: 'TV', status: 'Finished Airing', genre: 'Sci-Fi, Thriller, Psychological', episodes: 24 },
    { id: 5, title: 'Vinland Saga', image: 'https://placehold.co/400x600/18181B/ffffff?text=Vinland+Saga', score: 8.8, type: 'TV', status: 'Currently Airing', genre: 'Action, Adventure, Drama, Historical', episodes: 48 },
    { id: 6, title: 'Mushoku Tensei: Jobless Reincarnation', image: 'https://placehold.co/400x600/18181B/ffffff?text=Mushoku+Tensei', score: 8.4, type: 'TV', status: 'Currently Airing', genre: 'Fantasy, Isekai, Drama', episodes: 48 },
    { id: 7, title: 'Your Lie in April', image: 'https://placehold.co/400x600/18181B/ffffff?text=Your+Lie+in+April', score: 8.7, type: 'Movie', status: 'Finished Airing', genre: 'Drama, Music, Romance', episodes: 1 },
    { id: 8, title: 'Spy x Family', image: 'https://placehold.co/400x600/18181B/ffffff?text=Spy+x+Family', score: 8.6, type: 'TV', status: 'Currently Airing', genre: 'Action, Comedy, Shounen', episodes: 37 },
    { id: 9, title: 'Code Geass', image: 'https://placehold.co/400x600/18181B/ffffff?text=Code+Geass', score: 8.7, type: 'TV', status: 'Finished Airing', genre: 'Action, Mecha, Military, Sci-Fi', episodes: 50 },
    { id: 10, title: 'Hunter x Hunter (2011)', image: 'https://placehold.co/400x600/18181B/ffffff?text=HxH', score: 9.0, type: 'TV', status: 'Finished Airing', genre: 'Action, Adventure, Fantasy, Shounen', episodes: 148 },
    { id: 11, title: 'Demon Slayer: Kimetsu no Yaiba', image: 'https://placehold.co/400x600/18181B/ffffff?text=Demon+Slayer', score: 8.5, type: 'TV', status: 'Currently Airing', genre: 'Action, Demons, Historical, Shounen', episodes: 55 },
    { id: 12, title: 'A Silent Voice', image: 'https://placehold.co/400x600/18181B/ffffff?text=A+Silent+Voice', score: 8.9, type: 'Movie', status: 'Finished Airing', genre: 'Drama, School, Shounen', episodes: 1 },
    { id: 13, title: 'One Punch Man', image: 'https://placehold.co/400x600/18181B/ffffff?text=One+Punch+Man', score: 8.5, type: 'TV', status: 'Finished Airing', genre: 'Action, Comedy, Parody, Sci-Fi', episodes: 24 },
    { id: 14, title: 'Haikyuu!!', image: 'https://placehold.co/400x600/18181B/ffffff?text=Haikyuu!!', score: 8.4, type: 'TV', status: 'Finished Airing', genre: 'Comedy, Sports, School, Shounen', episodes: 85 },
    { id: 15, title: 'My Hero Academia', image: 'https://placehold.co/400x600/18181B/ffffff?text=MHA', score: 7.9, type: 'TV', status: 'Currently Airing', genre: 'Action, School, Shounen', episodes: 138 },
];

const allGenres = [...new Set(initialAnimeData.flatMap(a => a.genre.split(', ')))].sort();
const animeTypes = ['TV', 'Movie', 'OVA', 'Special', 'ONA', 'Music'];
const animeStatuses = ['Finished Airing', 'Currently Airing', 'Not Yet Aired'];

const StarIcon = ({ className }) => (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>
);

const FilterSection = ({ title, children }) => (
    <div className="py-4 border-b border-gray-700">
        <h3 className="font-semibold mb-3 text-white text-md">{title}</h3>
        {children}
    </div>
);

// --- Reusable Components ---

const Skeleton = ({ className }) => (
    <div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />
);

const SkeletonCard = () => (
    <div className="rounded-lg overflow-hidden group relative text-white">
        <Skeleton className="w-full h-72" />
        <div className="p-4">
            <Skeleton className="h-5 w-3/4 mb-3" />
            <Skeleton className="h-4 w-1/2" />
        </div>
    </div>
);

const FilterSidebar = ({ filters, setFilters }) => {
    const handleGenreChange = (genre) => {
        const newGenres = filters.genres.includes(genre)
            ? filters.genres.filter(g => g !== genre)
            : [...filters.genres, genre];
        setFilters({ ...filters, genres: newGenres });
    };

    return (
        <aside className="w-full lg:w-64 xl:w-72 flex-shrink-0">
            <div className="sticky top-24 bg-[#18181B] p-4 rounded-lg">
                <h2 className="text-xl font-bold mb-2 text-white">Filters</h2>
                
                <FilterSection title="Search">
                    <input
                        type="text"
                        placeholder="Search..."
                        value={filters.searchTerm}
                        onChange={e => setFilters({ ...filters, searchTerm: e.target.value })}
                        className="w-full bg-gray-700/50 border border-gray-600 rounded-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-[#E50914] text-white placeholder-gray-400"
                    />
                </FilterSection>

                <FilterSection title="Type">
                    <div className="flex flex-wrap gap-2">
                        {['All', ...animeTypes].map(type => (
                            <button key={type} onClick={() => setFilters({...filters, type})} className={`px-3 py-1 text-sm rounded-md transition-colors ${filters.type === type ? 'bg-[#E50914] text-white' : 'bg-gray-700/60 hover:bg-gray-600/80 text-gray-300'}`}>
                                {type}
                            </button>
                        ))}
                    </div>
                </FilterSection>

                <FilterSection title="Status">
                    <div className="flex flex-wrap gap-2">
                         {['All', ...animeStatuses].map(status => (
                            <button key={status} onClick={() => setFilters({...filters, status})} className={`px-3 py-1 text-sm rounded-md transition-colors ${filters.status === status ? 'bg-[#E50914] text-white' : 'bg-gray-700/60 hover:bg-gray-600/80 text-gray-300'}`}>
                                {status}
                            </button>
                        ))}
                    </div>
                </FilterSection>

                <FilterSection title="Min Score">
                     <input
                        type="range"
                        min="0"
                        max="10"
                        step="0.1"
                        value={filters.score}
                        onChange={e => setFilters({...filters, score: parseFloat(e.target.value)})}
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-[#E50914]"
                    />
                    <div className="text-right text-sm text-gray-400 mt-1">{filters.score.toFixed(1)}</div>
                </FilterSection>

                <FilterSection title="Genres">
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                        {allGenres.map(genre => (
                            <label key={genre} className="flex items-center space-x-3 cursor-pointer group">
                                <input
                                    type="checkbox"
                                    checked={filters.genres.includes(genre)}
                                    onChange={() => handleGenreChange(genre)}
                                    className="h-4 w-4 rounded bg-gray-700 border-gray-600 text-[#E50914] focus:ring-0 focus:ring-offset-0"
                                />
                                <span className="text-gray-300 group-hover:text-white transition-colors">{genre}</span>
                            </label>
                        ))}
                    </div>
                </FilterSection>
            </div>
        </aside>
    );
};

const AnimeCard = ({ anime }) => (
    <div className="rounded-lg overflow-hidden group relative text-white">
        <a href={`/anime-detail?id=${anime.id}`} className="absolute inset-0 z-10"></a>
        <img 
            src={anime.image} 
            alt={anime.title} 
            className="w-full h-72 object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => { e.target.onerror = null; e.target.src='https://placehold.co/400x600/18181B/ffffff?text=Error'; }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent"></div>
        <div className="absolute bottom-0 left-0 p-4">
            <h3 className="font-bold truncate text-lg">{anime.title}</h3>
            <div className="flex items-center text-xs text-gray-400 mt-1 space-x-2">
                <span>{anime.type}</span>
                <span className="w-1 h-1 bg-gray-500 rounded-full"></span>
                <span>{anime.episodes} eps</span>
                <span className="w-1 h-1 bg-gray-500 rounded-full"></span>
                <div className="flex items-center gap-1">
                    <StarIcon className="w-3 h-3 text-yellow-500" />
                    <span>{anime.score}</span>
                </div>
            </div>
        </div>
    </div>
);

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
    const pages = [...Array(totalPages).keys()].map(i => i + 1);

    return (
        <nav className="flex justify-center items-center gap-2 mt-8 text-white">
            <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} className="px-3 py-1 rounded-md bg-gray-800 hover:bg-[#E50914] disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                Prev
            </button>
            {pages.map(page => (
                <button key={page} onClick={() => onPageChange(page)} className={`w-8 h-8 rounded-md transition-colors ${currentPage === page ? 'bg-[#E50914] text-white' : 'bg-gray-800 hover:bg-gray-700'}`}>
                    {page}
                </button>
            ))}
            <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} className="px-3 py-1 rounded-md bg-gray-800 hover:bg-[#E50914] disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                Next
            </button>
        </nav>
    );
};

/**
 * The main application component.
 */
function App() {
    const [filters, setFilters] = useState({
        searchTerm: '',
        type: 'All',
        status: 'All',
        genres: [],
        score: 0,
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(true);
    const itemsPerPage = 12;

    // Simulate data fetching on initial load
    useEffect(() => {
        const timer = setTimeout(() => {
            setIsLoading(false);
        }, 1500); // Adjust time as needed
        return () => clearTimeout(timer);
    }, []);

    const filteredAnime = useMemo(() => {
        return initialAnimeData
            .filter(anime => anime.title.toLowerCase().includes(filters.searchTerm.toLowerCase()))
            .filter(anime => filters.type === 'All' || anime.type === filters.type)
            .filter(anime => filters.status === 'All' || anime.status === filters.status)
            .filter(anime => anime.score >= filters.score)
            .filter(anime => filters.genres.length === 0 || filters.genres.every(g => anime.genre.includes(g)));
    }, [filters]);

    const totalPages = Math.ceil(filteredAnime.length / itemsPerPage);
    const paginatedAnime = filteredAnime.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const handlePageChange = (page) => {
        if (page > 0 && page <= totalPages) {
            setCurrentPage(page);
        }
    };
    
    // Reset page to 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filters]);

    return (
        <div className="bg-[#0B0B0B] min-h-screen text-gray-300 font-sans">
            <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #2d2d2d;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #555;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #777;
                }
            `}</style>
            <header className="bg-black/50 backdrop-blur-sm sticky top-0 z-20 border-b border-gray-800">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
                    <a href="/" className="text-2xl font-bold text-[#E50914]">sakuraTV</a>
                    {/* Add Nav Links here if needed */}
                </div>
            </header>

            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Sidebar */}
                    <FilterSidebar filters={filters} setFilters={setFilters} />

                    {/* Main Content */}
                    <main className="flex-1">
                        {isLoading ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-4 sm:gap-6">
                                {[...Array(itemsPerPage)].map((_, index) => <SkeletonCard key={index} />)}
                            </div>
                        ) : paginatedAnime.length > 0 ? (
                            <>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-4 sm:gap-6">
                                    {paginatedAnime.map(anime => (
                                        <AnimeCard key={anime.id} anime={anime} />
                                    ))}
                                </div>
                                {totalPages > 1 && (
                                    <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} />
                                )}
                            </>
                        ) : (
                            <div className="text-center py-16 bg-[#18181B] rounded-lg">
                                <p className="text-gray-400 text-lg">No anime found matching your criteria.</p>
                                <p className="text-gray-500 text-sm mt-2">Try adjusting your filters.</p>
                            </div>
                        )}
                    </main>
                </div>
            </div>
        </div>
    );
}

export default App;