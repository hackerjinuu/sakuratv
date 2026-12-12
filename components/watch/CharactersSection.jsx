'use client';
// Moved verbatim from app/watch/page.js.
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Users } from 'lucide-react';
import { ApiService } from './shared';
import { SkeletonCharacters } from '@/components/Skeletons';

const CharactersSection = React.memo(({ animeId, animeTitle }) => {
    const [characters, setCharacters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showAllCharacters, setShowAllCharacters] = useState(false);
    const router = useRouter();

    const fetchCharacters = useCallback(async () => {
        if (!animeId) return;
        setLoading(true);
        setError(null);
        try {
            const data = await ApiService.getCharacters(animeId);
            setCharacters(data.characters || []);
        } catch (err) {
            setError('Failed to load characters.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [animeId]);

    useEffect(() => {
        fetchCharacters();
    }, [fetchCharacters]);

    const visibleCharacters = useMemo(() => {
        if (showAllCharacters) {
            return characters;
        }
        return characters.slice(0, 8);
    }, [characters, showAllCharacters]);

    const getRoleColor = (role) => {
        switch (role?.toLowerCase()) {
            case 'main': return 'bg-gradient-to-r from-blue-500/20 to-blue-600/20 border-blue-500/30 text-blue-300';
            case 'supporting': return 'bg-gradient-to-r from-green-500/20 to-green-600/20 border-green-500/30 text-green-300';
            case 'antagonist': return 'bg-gradient-to-r from-red-500/20 to-red-600/20 border-red-500/30 text-red-300';
            case 'protagonist': return 'bg-gradient-to-r from-purple-500/20 to-purple-600/20 border-purple-500/30 text-purple-300';
            default: return 'bg-gradient-to-r from-gray-500/20 to-gray-600/20 border-gray-500/30 text-gray-300';
        }
    };

    if (loading) {
        return (
            <div className="mt-8 bg-gradient-to-br from-[#18181B] to-[#0f0f0f] border border-gray-800/50 rounded-xl p-4 md:p-6 shadow-xl">
                <h2 className="text-xl font-bold text-white mb-4 bg-gradient-to-r from-[#E50914] to-red-600 bg-clip-text text-transparent">Characters</h2>
                <SkeletonCharacters count={6} />
            </div>
        );
    }

    if (error) {
        return (
            <div className="mt-8 bg-gradient-to-br from-[#18181B] to-[#0f0f0f] border border-gray-800/50 rounded-xl p-4 md:p-6 shadow-xl">
                <h2 className="text-xl font-bold text-white mb-4 bg-gradient-to-r from-[#E50914] to-red-600 bg-clip-text text-transparent">Characters</h2>
                <p className="text-center text-red-400">{error}</p>
            </div>
        );
    }

    if (!characters || characters.length === 0) {
        return (
            <div className="mt-8 bg-gradient-to-br from-[#18181B] to-[#0f0f0f] border border-gray-800/50 rounded-xl p-4 md:p-6 shadow-xl">
                <h2 className="text-xl font-bold text-white mb-4 bg-gradient-to-r from-[#E50914] to-red-600 bg-clip-text text-transparent">Characters</h2>
                <p className="text-center text-gray-400">No character information available for this anime.</p>
            </div>
        );
    }

    const handleCharacterClick = (character) => {
        if (character.voice_actor) {
            router.push(`/voice-artist?name=${encodeURIComponent(character.voice_actor)}&character=${encodeURIComponent(character.name)}&anime=${encodeURIComponent(animeTitle)}`);
        }
    };

    return (
        <div className="mt-8 bg-gradient-to-br from-[#18181B] to-[#0f0f0f] border border-gray-800/50 rounded-xl p-4 md:p-6 shadow-xl">
            <div className="flex flex-wrap items-center gap-4 mb-6">
                <h2 className="text-xl font-bold text-white bg-gradient-to-r from-[#E50914] to-red-600 bg-clip-text text-transparent">Characters ({characters.length})</h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {visibleCharacters.map((character, index) => (
                    <div
                        key={character.name}
                        onClick={() => handleCharacterClick(character)}
                        className="group bg-gradient-to-br from-gray-800/40 to-gray-900/40 backdrop-blur-sm border border-gray-700/30 rounded-2xl p-4 hover:border-[#E50914]/60 transition-all duration-300 hover:shadow-2xl hover:shadow-red-500/20 hover:-translate-y-2 transform cursor-pointer"
                        style={{ animationDelay: `${index * 50}ms` }}
                    >
                        <div className="flex flex-col items-center text-center gap-3">
                            <div className="relative">
                                {character.image_url ? (
                                    <div className="relative w-24 h-24 rounded-full overflow-hidden border-3 border-gray-600 group-hover:border-[#E50914] transition-all duration-300 shadow-xl group-hover:shadow-red-500/30 ring-2 ring-gray-800 group-hover:ring-[#E50914]/30">
                                        <Image
                                            src={character.image_url}
                                            alt={character.name}
                                            fill sizes="96px"
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                            onError={(e) => { e.currentTarget.src = 'https://placehold.co/96x96/1a1a1a/666666?text=No+Image'; }}
                                        />
                                    </div>
                                ) : (
                                    <div className="w-24 h-24 bg-gradient-to-br from-gray-700 to-gray-800 rounded-full border-3 border-gray-600 flex items-center justify-center shadow-xl ring-2 ring-gray-800">
                                        <span className="text-gray-400 text-xs font-medium">No Image</span>
                                    </div>
                                )}
                            </div>
                            <div className="w-full space-y-2">
                                <h3 className="font-bold text-white text-sm leading-tight line-clamp-2 group-hover:text-[#E50914] transition-colors duration-300 tracking-wide">{character.name}</h3>
                                {character.role && (
                                    <span className={`inline-block text-xs px-3 py-1.5 rounded-full border font-semibold ${getRoleColor(character.role)} transition-all duration-300 group-hover:scale-105 uppercase tracking-wider`}>
                                        {character.role}
                                    </span>
                                )}
                                {character.voice_actor && (
                                    <div className="text-xs text-gray-400 group-hover:text-[#EP50914] transition-colors duration-300 flex items-center gap-1">
                                        <Users className="w-3 h-3" />
                                        <span className="line-clamp-1">{character.voice_actor}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {characters.length > 8 && !showAllCharacters && (
                <div className="text-center mt-8">
                    <button
                        onClick={() => setShowAllCharacters(true)}
                        className="bg-gradient-to-r from-[#E50914] to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold py-3 px-8 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-red-500/30"
                    >
                        Show All Characters ({characters.length})
                    </button>
                </div>
            )}

            {characters.length > 8 && showAllCharacters && (
                <div className="text-center mt-8">
                    <button
                        onClick={() => setShowAllCharacters(false)}
                        className="bg-gradient-to-r from-gray-700 to-gray-800 hover:from-gray-600 hover:to-gray-900 text-white font-semibold py-3 px-8 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg"
                    >
                        Show Less
                    </button>
                </div>
            )}

        </div>
    );
});
CharactersSection.displayName = 'CharactersSection';

export { CharactersSection };
