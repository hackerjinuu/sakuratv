'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, Menu, X, Star, User, LogOut } from 'lucide-react';
import { useProfileStore } from '@/lib/profileStore'; // Corrected path
import Login from "@/app/login/page";


// --- Custom Hooks ---
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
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
  useEffect(() => {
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

// --- API Service (for search bar) ---
const apiService = {
  searchAnime: async (query) => {
    if (!query) return [];
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://https://sakuratvbackend.onrender.com:3001/api';
    try {
        const response = await fetch(`${API_URL}/anime/search?q=${encodeURIComponent(query)}&limit=5`);
        if (!response.ok) throw new Error('Network response was not ok');
        const data = await response.json();
        return data.results || [];
    } catch (error) {
        console.error("Search API call failed:", error);
        return [];
    }
  }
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
      const results = await apiService.searchAnime(query);
      setSearchResults(results || []);
      setShowResults(true);
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    performSearch(debouncedSearchTerm);
  }, [debouncedSearchTerm, performSearch]);

  const handleInputChange = (e) => setSearchTerm(e.target.value);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      window.location.href = `/Search?search=${encodeURIComponent(searchTerm.trim())}`;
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
        {isSearching && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="w-4 h-4 animate-spin rounded-full border-2 border-gray-400 border-t-[#E50914]"></div>
          </div>
        )}
      </form>
    </div>
  );
};


const Header = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { isLoggedIn, fetchUserData } = useProfileStore();

    useEffect(() => {
        // When the component mounts, if the user is logged in (from persisted state),
        // fetch their latest data like watchlist and favorites to ensure it's up to date.
        if (isLoggedIn) {
            fetchUserData();
        }
    }, [isLoggedIn, fetchUserData]);

    return (
        <header className="bg-black/50 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-800">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <a href="/" className="text-2xl font-bold text-[#E50914] hover:text-red-400 transition-colors flex-shrink-0">
                        sakuraTV
                    </a>
                    
                    <div className="hidden md:flex items-center gap-6 flex-1 ml-6">
                        <nav className="flex items-center gap-6">
                            <a href="/" className="text-gray-300 hover:text-white transition-colors">Home</a>
                            <a href="/Search" className="text-gray-300 hover:text-white transition-colors">Search</a>
                            <a href="/community" className="text-gray-300 font-medium">Community</a>
                        </nav>
                        <HeaderSearchBar />
                    </div>
                    
                    <div className="flex items-center gap-4">
                        <a href="/Search" className="md:hidden text-gray-400 hover:text-white p-2 rounded-md hover:bg-gray-700/50 transition-colors">
                            <Search className="w-5 h-5" />
                        </a>
                        
                        <Login />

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
                                <a href="/" className="text-gray-300 hover:text-white transition-colors" onClick={() => setIsMobileMenuOpen(false)}>Home</a>
                                <a href="/Search" className="text-gray-300 hover:text-white transition-colors" onClick={() => setIsMobileMenuOpen(false)}>Browse</a>
                                <a href="/community" className="text-[#E50914] font-medium" onClick={() => setIsMobileMenuOpen(false)}>Community</a>
                            </nav>
                        </div>
                    </div>
                )}
            </div>
        </header>
    );
};

export default Header;

