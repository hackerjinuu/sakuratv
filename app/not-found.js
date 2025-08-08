'use client';

import React from 'react';
import Link from 'next/link';
import { Home, ArrowLeft } from 'lucide-react';

export default function Custom404Page() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Decorative animated dots - positioned to be less intrusive on small screens */}
      <div className="absolute top-10 left-5 w-1.5 h-1.5 sm:w-2 sm:h-2 bg-red-500/40 rounded-full animate-pulse"></div>
      <div className="absolute top-20 right-10 w-1 h-1 bg-red-400/60 rounded-full animate-ping"></div>
      <div className="absolute bottom-24 left-1/4 w-1 h-1 sm:w-1.5 sm:h-1.5 bg-red-600/40 rounded-full animate-pulse"></div>
      <div className="absolute top-1/3 right-1/4 w-0.5 h-0.5 sm:w-1 sm:h-1 bg-red-300/50 rounded-full animate-ping"></div>

      {/* Character Image with glow behind */}
      <div className="mb-6">
        <div className="relative inline-block">
          {/* Glow behind */}
          <div className="absolute inset-0 bg-red-500/5 rounded-full blur-3xl -z-10"></div>

          {/* Image - now responsive */}
          <div className="text-center">
            <img
              src="/sukuna.png"
              alt="Sukuna"
              className="block w-64 h-auto sm:w-80 md:w-96 lg:w-[500px] shadow-lg object-contain relative z-10"
              draggable={false}
              onError={(e) => {
                e.target.style.display = 'none'; // Hide broken image icon
              }}
            />
          </div>
        </div>
      </div>

      {/* 404 Error Text - responsive font sizes */}
      <div className="text-center mb-8">
        <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold text-white mb-4">
          404 Error
        </h1>
        <p className="text-base sm:text-lg md:text-xl text-gray-400 max-w-sm md:max-w-md mx-auto">
          Oops! The page you are looking for does not exist or has been moved.
        </p>
      </div>

      {/* Back to Homepage Button - responsive padding */}
      <Link href="/" aria-label="Back to homepage">
        <button className="group bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white px-6 py-3 sm:px-8 sm:py-4 rounded-full font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-red-500/25 flex items-center space-x-3">
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform duration-300" />
          <Home className="w-5 h-5" />
          <span>Back to Homepage</span>
        </button>
      </Link>
    </div>
  );
}
