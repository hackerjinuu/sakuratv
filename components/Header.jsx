'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation'; // This hook helps to find the current path
import { useProfileStore } from '@/lib/profileStore';
import { Search, User } from 'lucide-react';

const Header = ({ hideNav = false }) => {
  const { isLoggedIn, user, logout } = useProfileStore();
  const pathname = usePathname(); // Get the current path

  return (
    <header className="bg-black/50 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-800">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-2xl font-bold text-[#E50914] hover:text-red-400 transition-colors">
            sakuraTV
          </Link>
          {!hideNav && (
            <nav className="hidden md:flex items-center gap-6">
              <Link 
                href="/" 
                className={`transition-colors ${pathname === '/' ? 'text-white' : 'text-gray-300 hover:text-white'}`}
              >
                Home
              </Link>
              <Link 
                href="/anime-list" 
                className={`transition-colors ${pathname.startsWith('/anime-list') ? 'text-[#E50914] font-medium' : 'text-gray-300 hover:text-white'}`}
              >
                Browse
              </Link>
              <Link 
                href="/my-profile" 
                className={`transition-colors ${pathname.startsWith('/my-profile') ? 'text-white' : 'text-gray-300 hover:text-white'}`}
              >
                Profile
              </Link>
            </nav>
          )}
        </div>

        {!hideNav && (
          <div className="flex items-center gap-4">
            <Link href="/anime-list" className="text-gray-400 hover:text-white p-2 rounded-md hover:bg-gray-700/50 transition-colors">
              <Search className="w-5 h-5" />
            </Link>
            {isLoggedIn ? (
              <div className="flex items-center gap-3">
                <span className="text-white text-sm hidden md:block">{user?.username}</span>
                <button
                  onClick={logout}
                  className="bg-red-900 hover:bg-red-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link href="/login" className="bg-gray-900 hover:bg-red-900 border border-red-900/50 text-white px-6 py-2 rounded-lg font-medium transition-all">
                Login
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
