import React from 'react';
import Link from 'next/link';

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
              <li><Link href="/search" className="hover:text-white transition-colors">All Anime</Link></li>
              <li><Link href="/search?type=Movie" className="hover:text-white transition-colors">Movies</Link></li>
              <li><Link href="/search?status=Currently%20Airing" className="hover:text-white transition-colors">Currently Airing</Link></li>
            </ul>
          </div>

          {/* Community Links */}
          <div>
            <h4 className="font-semibold text-white mb-3">Community</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="/community?tab=news" className="hover:text-white transition-colors">News</Link></li>
              <li><Link href="/community?tab=reviews" className="hover:text-white transition-colors">Reviews</Link></li>
              <li><Link href="/community?tab=discussions" className="hover:text-white transition-colors">Discussions</Link></li>
            </ul>
          </div>

          {/* Support Links */}
          <div>
            <h4 className="font-semibold text-white mb-3">Support</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="/help#faq" className="hover:text-white transition-colors">Help Center (FAQ)</Link></li>
              <li><Link href="/help?ticket=new#contact" className="hover:text-white transition-colors">Contact Us</Link></li>
              <li><Link href="/help?ticket=new&amp;topic=feedback#contact" className="hover:text-white transition-colors">Send Feedback</Link></li>
            </ul>
          </div>
        </div>

        {/* Copyright Section */}
        <div className="border-t border-gray-800 mt-8 pt-8 text-center">
          <p className="text-gray-500 text-sm">© {new Date().getFullYear()} sakuraTV. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

