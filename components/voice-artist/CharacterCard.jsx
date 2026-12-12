'use client';
// Moved verbatim from app/voice-artist/page.js.
import Image from 'next/image';
import { Star } from 'lucide-react';

// Character Card Component
const CharacterCard = ({ character, onClick }) => {
  const getRoleColor = (role) => {
    switch (role?.toLowerCase()) {
      case 'main': return 'bg-gradient-to-r from-blue-500/20 to-blue-600/20 border-blue-500/30 text-blue-300';
      case 'supporting': return 'bg-gradient-to-r from-green-500/20 to-green-600/20 border-green-500/30 text-green-300';
      case 'antagonist': return 'bg-gradient-to-r from-red-500/20 to-red-600/20 border-red-500/30 text-red-300';
      case 'protagonist': return 'bg-gradient-to-r from-purple-500/20 to-purple-600/20 border-purple-500/30 text-purple-300';
      default: return 'bg-gradient-to-r from-gray-500/20 to-gray-600/20 border-gray-500/30 text-gray-300';
    }
  };

  return (
    <div
      onClick={onClick}
      className="group bg-gradient-to-br from-gray-800/40 to-gray-900/40 backdrop-blur-sm border border-gray-700/30 rounded-2xl overflow-hidden hover:border-[#E50914]/60 transition-all duration-300 hover:shadow-2xl hover:shadow-red-500/20 hover:-translate-y-2 transform cursor-pointer"
    >
      <div className="aspect-[2/3] relative overflow-hidden poster-skeleton">
        <Image
          src={character.character_image}
          alt={character.character_name}
          fill sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          onError={(e) => {
            e.currentTarget.src = 'https://placehold.co/200x300/1a1a1a/666666?text=Character';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        {/* Anime Title Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <p className="text-xs text-gray-300 line-clamp-2">{character.anime_title}</p>
        </div>
      </div>
      
      <div className="p-4 space-y-2">
        <h3 className="font-bold text-white text-sm leading-tight line-clamp-2 group-hover:text-[#E50914] transition-colors duration-300">
          {character.character_name}
        </h3>
        
        {character.character_role && (
          <span className={`inline-block text-xs px-3 py-1.5 rounded-full border font-semibold ${getRoleColor(character.character_role)} transition-all duration-300 group-hover:scale-105 uppercase tracking-wider`}>
            {character.character_role}
          </span>
        )}
        
        {character.anime_score && (
          <div className="flex items-center gap-1 text-yellow-400 text-xs">
            <Star className="w-3 h-3 fill-current" />
            <span>{character.anime_score}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export { CharacterCard };
