import React from 'react';
import { Home, ArrowLeft } from 'lucide-react';

export default function Custom404Page() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white flex flex-col items-center justify-center px-6 relative overflow-hidden">
      {/* Decorative animated dots */}
      <div className="absolute top-20 left-10 w-2 h-2 bg-red-500/40 rounded-full animate-pulse"></div>
      <div className="absolute top-40 right-20 w-1 h-1 bg-red-400/60 rounded-full animate-ping"></div>
      <div className="absolute bottom-32 left-1/4 w-1.5 h-1.5 bg-red-600/40 rounded-full animate-pulse"></div>
      <div className="absolute top-1/3 right-1/3 w-1 h-1 bg-red-300/50 rounded-full animate-ping"></div>

      {/* Character Image with glow behind */}
      <div className="mb-4">
        <div className="relative inline-block">
          {/* Glow behind */}
          <div className="absolute inset-0 bg-red-500/5 rounded-full blur-3xl -z-10"></div>

          {/* Image */}
          <div className="text-center">
            <img
              src="/sukuna.png"
              alt="Sukuna"
              className="block w-[600px] h-[500px] shadow-lg object-cover relative z-10"
              draggable={false}
            />
          </div>
        </div>
      </div>

      {/* 404 Error Text */}
      <div className="text-center mb-8">
        <h1 className="text-6xl md:text-7xl font-bold text-white mb-4">
          404 Error
        </h1>
        <p className="text-gray-400 text-lg md:text-xl max-w-md mx-auto">
          Oops! We can't find this page.
        </p>
      </div>

      {/* Back to Homepage Button */}
      <a href="/" aria-label="Back to homepage">
        <button className="group bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white px-8 py-4 rounded-full font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-red-500/25 flex items-center space-x-3">
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform duration-300" />
          <Home className="w-5 h-5" />
          <span>Back to homepage</span>
        </button>
      </a>
    </div>
  );
}
