import React from 'react';

const Footer = () => {
  return (
    <footer className="bg-[#18181B] border-t border-gray-800 mt-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-8">
          {/* Brand Section */}
          <div>
            <h3 className="text-xl font-bold text-[#E50914] mb-4">sakuraTV</h3>
            <p className="text-gray-400 text-sm">Your ultimate destination for anime streaming.</p>
          </div>

          {/* Browse Links */}
          <div>
            <h4 className="font-semibold text-white mb-3">Browse</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><a href="/Search" className="hover:text-white transition-colors">All Anime</a></li>
              <li><a href="/Search?type=Movie" className="hover:text-white transition-colors">Movies</a></li>
              <li><a href="/Search?status=Currently Airing" className="hover:text-white transition-colors">Currently Airing</a></li>
            </ul>
          </div>

          {/* Community Links */}
          <div>
            <h4 className="font-semibold text-white mb-3">Community</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><a href="/community" className="hover:text-white transition-colors">Forum</a></li>
              <li><a href="/community" className="hover:text-white transition-colors">Reviews</a></li>
              <li><a href="/community" className="hover:text-white transition-colors">News</a></li>
            </ul>
          </div>

          {/* Support Links */}
          <div>
            <h4 className="font-semibold text-white mb-3">Support</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><a href="/help" className="hover:text-white transition-colors">Help Center</a></li>
              <li><a href="/help" className="hover:text-white transition-colors">Contact Us</a></li>
              <li><a href="/help" className="hover:text-white transition-colors">Feedback</a></li>
            </ul>
          </div>
        </div>

        {/* Copyright Section */}
        <div className="border-t border-gray-800 mt-8 pt-8 text-center">
          <p className="text-gray-500 text-sm">© 2025 sakuraTV. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

