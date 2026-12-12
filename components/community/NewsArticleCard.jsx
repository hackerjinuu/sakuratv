'use client';
// Moved verbatim from app/community/page.js.
import Image from 'next/image';
import { Clock } from 'lucide-react';

const NewsArticleCard = ({ article }) => (
  <div className="bg-[#18181B] rounded-lg overflow-hidden shadow-lg hover:shadow-red-500/20 transition-shadow duration-300 group border border-gray-800">
    <div className="overflow-hidden relative h-48 poster-skeleton">
        <Image 
          src={article.imageUrl} 
          alt={article.title} 
          fill sizes="(min-width: 768px) 33vw, 100vw"
          style={{ objectFit: 'cover' }}
          className="group-hover:scale-105 transition-transform duration-300" 
        />
    </div>
    <div className="p-5">
      <p className="text-[#E50914] text-sm font-semibold mb-2">{article.category}</p>
      <h3 className="text-lg font-bold text-gray-100 mb-3 group-hover:text-[#E50914] transition-colors duration-300">{article.title}</h3>
      <div className="flex items-center text-xs text-gray-400">
        <Clock className="h-4 w-4 mr-1.5" />
        <span>{new Date(article.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
      </div>
    </div>
  </div>
);

export { NewsArticleCard };
