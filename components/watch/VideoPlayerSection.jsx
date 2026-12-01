'use client';
// Moved verbatim from app/watch/page.js.
import React, { useState, useEffect } from 'react';
import { Play, ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react';
import { ToggleSwitch } from './ToggleSwitch';
import { EpisodeList } from './EpisodeList';

const VideoPlayerSection = React.memo(({ animeDetails, selectedEpisode, onEpisodeSelect, onPrev, onNext, autoPlay, onToggleAutoPlay, autoNext, onToggleAutoNext, onToggleLight, isLightOff }) => {
    const [currentServer, setCurrentServer] = useState('HD-1');
    const [showRealPlayer, setShowRealPlayer] = useState(false);
    const [isPlayerLoading, setIsPlayerLoading] = useState(false);
    const currentEpisodeData = animeDetails.episodes_list?.find(e => e.episode_number === selectedEpisode);
    const videoUrl = currentEpisodeData?.video_url;

    const handlePlayClick = () => {
        if (videoUrl) {
            setIsPlayerLoading(true);
            setShowRealPlayer(true);
        }
    };

    const handlePlayerLoad = () => {
        setIsPlayerLoading(false);
    };

    useEffect(() => {
        setShowRealPlayer(false);
        setIsPlayerLoading(false);
    }, [selectedEpisode, animeDetails]);

    return (
        <div className={`bg-[#18181B] border border-gray-800 rounded-lg overflow-hidden transition-all duration-300 ${isLightOff ? 'shadow-2xl shadow-red-500/20' : ''}`}>
          <div className={`aspect-video relative bg-black ${isLightOff ? 'relative z-50' : ''}`}>
            {isPlayerLoading && (
                <div className="absolute inset-0 bg-black z-20" role="status" aria-label="Loading video">
                    <div className="absolute inset-0 animate-pulse bg-gray-800/60" />
                    <div className="absolute inset-x-6 bottom-6 space-y-3">
                        <div className="h-1.5 w-full rounded-full bg-gray-700/70" />
                        <div className="flex justify-between"><div className="h-4 w-24 rounded bg-gray-700/70" /><div className="h-4 w-16 rounded bg-gray-700/70" /></div>
                    </div>
                </div>
            )}
            {showRealPlayer && videoUrl ? (
                <iframe
                    className={`w-full h-full transition-opacity duration-300 ${isPlayerLoading ? 'opacity-0' : 'opacity-100'}`}
                    src={videoUrl}
                    title="Video player"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    onLoad={handlePlayerLoad}>
                </iframe>
            ) : (
                <div
                    className="w-full h-full flex items-center justify-center cursor-pointer bg-cover bg-center"
                    style={{ backgroundImage: `url(${animeDetails.image_url || 'https://placehold.co/1280x720/1a1a1a/666666?text=No+Preview'})` }}
                    onClick={handlePlayClick}
                >
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm"></div>
                    <div className="relative z-10 flex flex-col items-center text-white p-4">
                        {!videoUrl ? (
                             <div className="bg-black/70 p-4 rounded-lg text-center">
                                <h3 className="text-xl font-bold mb-2">Video Not Available</h3>
                                <p className="text-gray-300">We couldn&apos;t find a video source for this episode. Please try another server or check back later.</p>
                            </div>
                        ) : (
                             <button
                                className="bg-[#E50914]/80 hover:bg-[#E50914] text-white p-5 rounded-full transition-all duration-300 transform hover:scale-110 shadow-lg shadow-black/50"
                                aria-label="Play video"
                            >
                                <Play className="w-10 h-10 ml-1" />
                            </button>
                        )}
                    </div>
                </div>
            )}
          </div>
           <div>
              <div className="p-4 space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-y-3 gap-x-4 text-sm">
                  <div className="flex items-center gap-4 flex-wrap">
                    <button onClick={onToggleLight} className="flex items-center gap-1.5 hover:text-[#E50914] transition-colors"><Lightbulb size={16} /> Light</button>
                    <ToggleSwitch id="auto-play" checked={autoPlay} onChange={onToggleAutoPlay} label="Auto Play" />
                    <ToggleSwitch id="auto-next" checked={autoNext} onChange={onToggleAutoNext} label="Auto Next" />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button onClick={onPrev} className="bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600 px-3 py-1.5 rounded-md flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed" aria-label="Previous Episode" disabled={!onPrev}><ChevronLeft size={16}/> Prev</button>
                    <button onClick={onNext} className="bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600 px-3 py-1.5 rounded-md flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed" aria-label="Next Episode" disabled={!onNext}>Next <ChevronRight size={16}/></button>
                  </div>
                </div>
                <div className="flex items-center gap-4 flex-wrap">
                  <p className="text-white">You are watching: <span className="font-semibold">Episode {selectedEpisode}</span></p>
                  <div className="flex gap-2 items-center flex-wrap">
                    <span className="font-semibold">Servers:</span>
                    {['HD-1', 'HD-2', 'HD-3'].map(server => (<button key={server} onClick={() => setCurrentServer(server)} className={`px-3 py-1 rounded-md text-sm transition-colors ${currentServer === server ? 'bg-[#E50914]' : 'bg-gray-800/80 hover:bg-gray-700/80'}`}>{server}</button>))}
                  </div>
                </div>
                <div className="bg-red-900/30 text-red-300 border border-red-500/30 p-3 rounded-lg"><p className="text-sm">If the current server doesn&apos;t work, please try other servers.</p></div>
              </div>
              <EpisodeList episodes={animeDetails.episodes_list || []} selectedEpisode={selectedEpisode} onEpisodeSelect={onEpisodeSelect} />
          </div>
        </div>
    );
});
VideoPlayerSection.displayName = 'VideoPlayerSection';

export { VideoPlayerSection };
