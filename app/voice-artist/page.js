'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Star, Users, Sparkles } from 'lucide-react';
import Header from '@/components/Header';
import { ApiService } from '@/components/voice-artist/shared';
import { PageSkeletonLoader } from '@/components/voice-artist/PageSkeletonLoader';
import { CharacterCard } from '@/components/voice-artist/CharacterCard';
import { usePageMeta } from '@/lib/usePageMeta';

// Main Content Component
const VoiceArtistContent = () => {
  const [voiceArtist, setVoiceArtist] = useState(null);
  usePageMeta(voiceArtist?.name && `${voiceArtist.name} (voice actor)`, voiceArtist?.name && `Characters voiced by ${voiceArtist.name} on sakuraTV.`);
  const [characters, setCharacters] = useState([]);
  const [featuredCharacter, setFeaturedCharacter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAllCharacters, setShowAllCharacters] = useState(false);

  const searchParams = useSearchParams();
  const router = useRouter();
  
  const artistName = searchParams.get('name');
  const characterName = searchParams.get('character');
  const animeTitle = searchParams.get('anime');

  useEffect(() => {
    const fetchVoiceArtistData = async () => {
      if (!artistName) {
        setError('Voice artist name is required');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const data = await ApiService.getVoiceArtist(artistName);
        
        if (data.success) {
          setVoiceArtist(data.voiceArtist);
          setCharacters(data.characters || []);
          
          // Set featured character if provided
          if (characterName && animeTitle) {
            const featured = data.characters.find(
              char => char.character_name === characterName && char.anime_title === animeTitle
            );
            setFeaturedCharacter(featured || data.characters[0]);
          } else {
            setFeaturedCharacter(data.characters[0]);
          }
        } else {
          setError(data.message || 'Failed to load voice artist data');
        }
      } catch (err) {
        console.error('Error fetching voice artist:', err);
        setError('Failed to load voice artist data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchVoiceArtistData();
  }, [artistName, characterName, animeTitle]);

  const handleCharacterClick = (character) => {
    if (character.anime_id) {
      router.push(`/watch?id=${character.anime_id}`);
    }
  };

  const visibleCharacters = showAllCharacters ? characters : characters.slice(0, 12);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
        <Header />
        <PageSkeletonLoader />
      </div>
    );
  }

  if (error || !voiceArtist) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-10 bg-[#18181B] rounded-lg border border-gray-800">
            <p className="text-red-400 mb-4">{error || 'Voice artist not found'}</p>
            <button
              onClick={() => router.back()}
              className="bg-[#E50914] hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="mb-6 text-sm text-gray-400" aria-label="Breadcrumb">
          <ol className="list-none p-0 inline-flex flex-wrap items-center">
            <li className="flex items-center">
              <Link href="/" className="hover:text-[#E50914] transition-colors">Home</Link>
              <span className="mx-2">/</span>
            </li>
            {animeTitle && (
              <>
                <li className="flex items-center">
                  <button onClick={() => router.back()} className="hover:text-[#E50914] transition-colors">
                    {animeTitle}
                  </button>
                  <span className="mx-2">/</span>
                </li>
              </>
            )}
            <li className="flex items-center">
              <span className="text-gray-200">Voice Artist</span>
            </li>
          </ol>
        </nav>

        {/* Voice Artist Profile Header */}
        <div className="bg-gradient-to-br from-[#18181B] to-[#0f0f0f] border border-gray-800/50 rounded-xl p-6 md:p-8 mb-8 shadow-xl">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            {/* Profile Image */}
            <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden border-4 border-[#E50914]/30 shadow-2xl shadow-red-500/20 flex-shrink-0 mx-auto md:mx-0">
              <Image
                src={voiceArtist.image_url}
                alt={voiceArtist.name}
                fill sizes="192px"
                className="object-cover"
                onError={(e) => {
                  e.currentTarget.src = 'https://placehold.co/400x400/1a1a1a/E50914?text=VA';
                }}
              />
            </div>

            {/* Profile Info */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex items-center gap-2 mb-2 justify-center md:justify-start">
                <Sparkles className="w-6 h-6 text-[#E50914]" />
                <span className="text-sm text-gray-400 uppercase tracking-wider">Voice Artist</span>
              </div>
              
              <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 bg-gradient-to-r from-white to-gray-300 bg-clip-text">
                {voiceArtist.name}
              </h1>
              
              {voiceArtist.name_japanese && (
                <p className="text-xl text-gray-400 mb-4">{voiceArtist.name_japanese}</p>
              )}
              
              <div className="flex items-center gap-6 text-sm text-gray-300 justify-center md:justify-start flex-wrap">
                <div className="flex items-center gap-2 bg-gray-800/50 px-4 py-2 rounded-full">
                  <Users className="w-4 h-4 text-[#E50914]" />
                  <span><strong>{voiceArtist.total_characters}</strong> Characters</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Featured Character Section */}
        {featuredCharacter && (
          <div className="bg-gradient-to-br from-[#18181B] to-[#0f0f0f] border border-gray-800/50 rounded-xl p-6 mb-8 shadow-xl">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-yellow-400 fill-current" />
              Featured Character
            </h2>
            
            <div 
              onClick={() => handleCharacterClick(featuredCharacter)}
              className="flex flex-col sm:flex-row gap-6 items-start cursor-pointer group"
            >
              <div className="relative w-32 h-48 rounded-xl overflow-hidden border-2 border-gray-700 group-hover:border-[#E50914] transition-all duration-300 flex-shrink-0 shadow-lg">
                <Image
                  src={featuredCharacter.character_image}
                  alt={featuredCharacter.character_name}
                  fill sizes="(min-width: 1024px) 33vw, 100vw"
                  className="object-cover group-hover:scale-110 transition-transform duration-300"
                />
              </div>
              
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-[#E50914] transition-colors">
                  {featuredCharacter.character_name}
                </h3>
                
                {featuredCharacter.character_name_japanese && (
                  <p className="text-gray-400 mb-3">{featuredCharacter.character_name_japanese}</p>
                )}
                
                <div className="flex items-center gap-4 mb-3 flex-wrap">
                  <span className="text-sm bg-gray-800/80 px-3 py-1 rounded-full text-gray-300">
                    {featuredCharacter.character_role}
                  </span>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-400">from</span>
                    <span className="text-sm font-semibold text-white">{featuredCharacter.anime_title}</span>
                  </div>
                  
                  {featuredCharacter.anime_score && (
                    <div className="flex items-center gap-1 text-yellow-400">
                      <Star className="w-4 h-4 fill-current" />
                      <span className="text-sm font-semibold">{featuredCharacter.anime_score}</span>
                    </div>
                  )}
                </div>
                
                {featuredCharacter.character_description && (
                  <p className="text-sm text-gray-300 line-clamp-3">
                    {featuredCharacter.character_description}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* All Characters Grid */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-6 bg-gradient-to-r from-[#E50914] to-red-600 bg-clip-text text-transparent">
            All Characters ({characters.length})
          </h2>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {visibleCharacters.map((character, index) => (
              <CharacterCard
                key={`${character.anime_id}-${character.character_name}-${index}`}
                character={character}
                onClick={() => handleCharacterClick(character)}
              />
            ))}
          </div>

          {/* Show More/Less Button */}
          {characters.length > 12 && (
            <div className="text-center mt-8">
              <button
                onClick={() => setShowAllCharacters(!showAllCharacters)}
                className="bg-gradient-to-r from-[#E50914] to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold py-3 px-8 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-red-500/30"
              >
                {showAllCharacters ? 'Show Less' : `Show All Characters (${characters.length})`}
              </button>
            </div>
          )}
        </div>

        {/* Back Button */}
        <div className="text-center mt-8">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 bg-gray-800/80 hover:bg-gray-700/80 text-white font-medium py-3 px-6 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Anime
          </button>
        </div>
      </main>
    </div>
  );
};

// Main Page Component with Suspense
const VoiceArtistPage = () => {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
        <Header />
        <PageSkeletonLoader />
      </div>
    }>
      <VoiceArtistContent />
    </Suspense>
  );
};

export default VoiceArtistPage;
