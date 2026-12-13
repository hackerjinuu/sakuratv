'use client';

import React, { useState, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Search, Menu, X } from 'lucide-react';
import UserMenu from "@/components/account/UserMenu";
import { API_URL } from '@/lib/config';
import { SkeletonSearchRows } from '@/components/Skeletons';
import { formatScore } from '@/lib/utils';

// --- Custom Hooks ---
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  return debouncedValue;
};

const useClickOutside = (ref, handler) => {
  React.useEffect(() => {
    const listener = (event) => {
      if (!ref.current || ref.current.contains(event.target)) {
        return;
      }
      handler(event);
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
};

const StarIcon = ({ className, filled = true }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 20 20">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

const HeaderSearchBar = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef(null);
  // The term just submitted with Enter; its suggestions shouldn't pop up afterwards.
  const submittedRef = useRef(null);
  const router = useRouter();

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const handleCloseResults = useCallback(() => {
      setShowResults(false);
  }, []);

  useClickOutside(searchRef, handleCloseResults);

  const performSearch = useCallback(async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }
    setIsSearching(true);
    try {
      // --- IMPROVEMENT: Uses the unified ApiService class ---
      const baseUrl = API_URL;
      const response = await fetch(`${baseUrl}/anime/search?q=${encodeURIComponent(query)}&limit=5`);
      if (!response.ok) throw new Error('Network response was not ok');
      const data = await response.json();
      const results = data.results || [];
      setSearchResults(results);
      setShowResults(submittedRef.current !== query.trim());
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  React.useEffect(() => {
    performSearch(debouncedSearchTerm);
  }, [debouncedSearchTerm, performSearch]);

  const handleInputChange = (e) => { submittedRef.current = null; setSearchTerm(e.target.value); };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      submittedRef.current = searchTerm.trim();
      setShowResults(false);
      router.push(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <div className="relative flex-1 max-w-md mx-4" ref={searchRef}>
      <form onSubmit={handleSearchSubmit} className="relative">
        <input
          type="text"
          placeholder="Search anime..."
          value={searchTerm}
          onChange={handleInputChange}
          className="w-full px-4 py-2 pl-10 pr-4 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent transition-all"
        />
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
      </form>
      {isSearching && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#18181B] border border-gray-700 rounded-lg shadow-xl z-50 overflow-hidden">
          <SkeletonSearchRows count={4} />
        </div>
      )}
      {!isSearching && showResults && searchResults.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#18181B] border border-gray-700 rounded-lg shadow-xl z-50 max-h-96 overflow-y-auto">
          {searchResults.map((anime) => (
             <Link key={anime._id} href={`/anime-detail?id=${anime._id}`} className="flex items-center gap-3 p-3 hover:bg-gray-700/50 cursor-pointer transition-colors border-b border-gray-700/50 last:border-b-0">
              <div className="w-12 h-16 flex-shrink-0 rounded overflow-hidden bg-gray-700 relative">
                <Image src={anime.image_url} alt={anime.title_english || anime.title} fill sizes="48px" className="object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-white font-medium line-clamp-1 mb-1">{anime.title_english || anime.title}</h4>
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <span>{anime.type}</span> • <span>{anime.aired_from_year}</span>
                  {anime.score && (<><span>•</span><div className="flex items-center gap-1"><StarIcon className="w-3 h-3 text-yellow-500" /><span>{formatScore(anime.score)}</span></div></>)}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};


// Top-level pages in the menu. The current one is highlighted.
const NAV_LINKS = [
    { href: '/', label: 'Home', mobileLabel: 'Home', match: (p) => p === '/' },
    { href: '/search', label: 'Search', mobileLabel: 'Browse', match: (p) => p.toLowerCase().startsWith('/search') },
    { href: '/community', label: 'Community', mobileLabel: 'Community', match: (p) => p.startsWith('/community') },
    { href: '/app', label: 'Get the App', mobileLabel: 'Get the App', match: (p) => p === '/app' },
];

const navClass = (active) => active
    ? 'text-white font-semibold border-b-2 border-[#E50914] pb-0.5'
    : 'text-gray-300 hover:text-white transition-colors';

const Header = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const pathname = usePathname() || '';

    return (
        <header className="bg-black/50 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-800">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <Link href="/" className="text-2xl font-bold text-[#E50914] hover:text-red-400 transition-colors flex-shrink-0">
                        sakuraTV
                    </Link>
                    <div className="hidden md:flex items-center gap-6 flex-1 ml-6">
                        <nav className="flex items-center gap-6">
                            {NAV_LINKS.map(link => {
                                const active = link.match(pathname);
                                return <Link key={link.href} href={link.href} className={navClass(active)} aria-current={active ? 'page' : undefined}>{link.label}</Link>;
                            })}
                        </nav>
                        <HeaderSearchBar />
                    </div>
                    <div className="flex items-center gap-4">
                        <Link href="/search" className="md:hidden text-gray-400 hover:text-white p-2 rounded-md hover:bg-gray-700/50 transition-colors">
                            <Search className="w-5 h-5" />
                        </Link>
                        <UserMenu />
                        <button
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className="md:hidden p-2 text-gray-400 hover:text-white" aria-label="Toggle mobile menu">
                            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-6 h-6" />}
                        </button>
                    </div>
                </div>

                {isMobileMenuOpen && (
                    <div className="md:hidden border-t border-gray-700 py-4">
                        <div className="space-y-4">
                            <HeaderSearchBar />
                            <nav className="flex flex-col space-y-3">
                                {NAV_LINKS.map(link => {
                                    const active = link.match(pathname);
                                    return <Link key={link.href} href={link.href} className={active ? 'text-[#E50914] font-semibold' : 'text-gray-300 hover:text-white transition-colors'} aria-current={active ? 'page' : undefined} onClick={() => setIsMobileMenuOpen(false)}>{link.mobileLabel}</Link>;
                                })}
                            </nav>
                        </div>
                    </div>
                )}
            </div>
        </header>
    );
};

export default Header;

