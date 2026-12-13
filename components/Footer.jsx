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
            <Link href="/app" className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#E50914]/40 bg-[#E50914]/10 px-3 py-2 text-sm font-medium text-white hover:bg-[#E50914]/20 transition-colors">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M17.6 9.48l1.84-3.18a.5.5 0 0 0-.87-.5l-1.86 3.22a11.4 11.4 0 0 0-9.42 0L5.43 5.8a.5.5 0 0 0-.87.5L6.4 9.48A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z"/></svg>
              Get the Android app
            </Link>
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

