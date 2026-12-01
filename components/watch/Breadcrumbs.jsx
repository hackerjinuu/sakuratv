'use client';
// Moved verbatim from app/watch/page.js.
import React from 'react';
import Link from 'next/link';

const Breadcrumbs = React.memo(({ animeDetails }) => (
    <nav className="container mx-auto px-4 py-2 text-sm text-gray-400" aria-label="Breadcrumb">
      <ol className="list-none p-0 inline-flex">
        <li className="flex items-center">
          <Link href="/" className="hover:text-[#E50914]">Home</Link>
          <span className="mx-2">/</span>
        </li>
        <li className="flex items-center">
          <Link href="/Search" className="hover:text-[#E50914] capitalize">{animeDetails.type || 'Anime'}</Link>
           <span className="mx-2">/</span>
        </li>
        <li className="flex items-center">
          <span className="text-gray-200 line-clamp-1">{animeDetails.title_english || animeDetails.title}</span>
        </li>
      </ol>
    </nav>
));
Breadcrumbs.displayName = 'Breadcrumbs';

export { Breadcrumbs };
