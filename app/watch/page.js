'use client';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Play, Pause, Volume2, VolumeX, Maximize2, Minimize2,
  SkipBack, SkipForward, Settings, Subtitles, Download,
  Heart, Bookmark, Share2, ChevronLeft, ChevronRight,
  ThumbsUp, MessageCircle, Star, Clock, Calendar,
  Grid3X3, List, Eye, Users, Zap, AlertCircle, CheckCircle,
  Menu, Bell, Sun, Moon, Search, Filter, X, Plus
} from 'lucide-react';
import Login from "../login/page";
import { getAuthToken } from '@/lib/profileStore';

// Updated Video Player API Service for your data structure
class VideoPlayerApiService {
  static baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/anime';

  static async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const token = getAuthToken();
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await response.json();
      }
      return await response.text();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  static async getAnimeDetails(animeId) {
    try {
      const data = await this.request(`/${animeId}`);
      return this.normalizeAnimeData(data);
    } catch (error) {
      console.error('Failed to fetch anime details:', error);
      throw error;
    }
  }

  static async getEpisodes(animeId) {
    try {
      const data = await this.request(`/${animeId}`);
      const episodes = data.episodes || [];
      return episodes.map(episode => this.normalizeEpisodeData(episode, animeId));
    } catch (error) {
      console.error('Failed to fetch episodes:', error);
      return [];
    }
  }

  static async getVideoSources(animeId, episodeNumber) {
    try {
      const data = await this.request(`/${animeId}`);
      const episode = data.episodes?.find(ep => ep.number === episodeNumber);
      
      if (!episode || !episode.video_url) {
        throw new Error('Episode not found or no video URL');
      }

      return {
        sources: [{ quality: '1080p', url: episode.video_url, server: 'Primary Server' }],
        subtitles: []
      };
    } catch (error) {
      console.error('Failed to fetch video sources:', error);
      return {
        sources: [{ quality: '1080p', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', server: 'Fallback Server' }],
        subtitles: []
      };
    }
  }

  static async updateWatchProgress(animeId, episodeNumber, currentTime, duration) {
    try {
      await this.request(`/${animeId}/episode/${episodeNumber}/progress`, {
        method: 'POST',
        body: JSON.stringify({ currentTime, duration, progress: (currentTime / duration) * 100 }),
      });
    } catch (error) {
      console.error('Failed to save watch progress:', error);
    }
  }

  static async markEpisodeWatched(animeId, episodeNumber) {
    try {
      await this.request(`/${animeId}/episode/${episodeNumber}/watched`, { method: 'POST' });
    } catch (error) {
      console.error('Failed to mark episode as watched:', error);
    }
  }

  static async getWatchProgress(animeId, episodeNumber) {
    try {
      const data = await this.request(`/${animeId}/episode/${episodeNumber}/progress`);
      return data.currentTime || 0;
    } catch (error) {
      console.error('Failed to get watch progress:', error);
      return 0;
    }
  }
  
  static normalizeAnimeData(data) {
    return {
      id: data._id,
      title: data.title,
      description: data.description,
      totalEpisodes: data.episodes ? data.episodes.length : 0,
      images: { poster: data.poster_url, banner: data.banner_url || data.poster_url },
      rating: data.rating || 'N/A',
      year: data.year || new Date().getFullYear(),
      status: data.status || 'completed',
      type: data.type || 'TV',
      genres: data.genres || []
    };
  }

  static normalizeEpisodeData(episode, animeId) {
    return {
      id: `${animeId}-${episode.number}`,
      number: episode.number,
      title: episode.title,
      video_url: episode.video_url,
      description: episode.description || `Episode ${episode.number}`,
      duration: episode.duration || 1440,
      thumbnail: episode.thumbnail || `https://via.placeholder.com/300x169?text=Episode+${episode.number}`,
      airDate: episode.airDate || new Date().toISOString(),
      isWatched: episode.isWatched || false,
      progress: episode.progress || 0
    };
  }
}

const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  });
  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.error(error);
    }
  };
  return [storedValue, setValue];
};

const LoadingSpinner = () => (
  <div className="flex items-center justify-center p-8">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#E50914]"></div>
  </div>
);

const CustomVideoPlayer = ({ videoSources, subtitles, onTimeUpdate, onEnded, startTime = 0 }) => {
  const videoRef = useRef(null);
  const playerContainerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(startTime);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [selectedQuality, setSelectedQuality] = useState(videoSources[0]?.quality || '720p');
  const [showSettings, setShowSettings] = useState(false);
  const [buffered, setBuffered] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
      if (startTime > 0 && video.currentTime < startTime) {
        video.currentTime = startTime;
      }
    };
    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      onTimeUpdate?.(video.currentTime, video.duration);
    };
    const handleProgress = () => {
      if (video.buffered.length > 0) setBuffered(video.buffered.end(video.buffered.length - 1));
    };
    
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', onEnded);
    video.addEventListener('progress', handleProgress);
    video.addEventListener('play', () => setIsPlaying(true));
    video.addEventListener('pause', () => setIsPlaying(false));

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('progress', handleProgress);
      video.removeEventListener('play', () => setIsPlaying(true));
      video.removeEventListener('pause', () => setIsPlaying(false));
    };
  }, [onTimeUpdate, onEnded, startTime]);

  useEffect(() => {
    const video = videoRef.current;
    if (video && videoSources.length > 0) {
      const newSource = videoSources.find(s => s.quality === selectedQuality);
      if (newSource && video.src !== newSource.url) {
        const time = video.currentTime;
        const wasPlaying = !video.paused;
        video.src = newSource.url;
        video.addEventListener('loadedmetadata', () => {
          video.currentTime = time;
          if (wasPlaying) video.play().catch(console.error);
        }, { once: true });
      }
    }
  }, [selectedQuality, videoSources]);

  const togglePlay = () => videoRef.current?.paused ? videoRef.current?.play() : videoRef.current?.pause();
  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    videoRef.current.currentTime = ((e.clientX - rect.left) / rect.width) * duration;
  };
  const handleVolumeChange = (newVolume) => {
    videoRef.current.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };
  const toggleMute = () => handleVolumeChange(isMuted ? volume : 0);
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      playerContainerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };
  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const skip = (seconds) => videoRef.current.currentTime += seconds;
  const formatTime = (time) => new Date(time * 1000).toISOString().substr(11, 8);

  useEffect(() => {
    let timeout;
    const container = playerContainerRef.current;
    const resetTimeout = () => {
      setShowControls(true);
      clearTimeout(timeout);
      if (isPlaying) timeout = setTimeout(() => setShowControls(false), 3000);
    };
    container?.addEventListener('mousemove', resetTimeout);
    return () => {
      clearTimeout(timeout);
      container?.removeEventListener('mousemove', resetTimeout);
    };
  }, [isPlaying]);

  if (!videoSources || videoSources.length === 0) return <div className="w-full h-full bg-black flex items-center justify-center text-white"><AlertCircle className="w-8 h-8 mr-2" /> No video source available.</div>;

  return (
    <div ref={playerContainerRef} className="relative group bg-black w-full h-full">
      <video ref={videoRef} className="w-full h-full" src={videoSources.find(s => s.quality === selectedQuality)?.url} onClick={togglePlay} crossOrigin="anonymous" />
      <div className={`absolute inset-0 bg-gradient-to-t from-black/70 to-transparent transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
        <div className="absolute inset-0 flex items-center justify-center">
          <button onClick={togglePlay} className="bg-black/50 hover:bg-[#E50914] rounded-full p-2 sm:p-4 transition-all duration-200 scale-125 hover:scale-150 opacity-0 group-hover:opacity-100">
            {isPlaying ? <Pause className="w-6 h-6 sm:w-8 sm:h-8 text-white" /> : <Play className="w-6 h-6 sm:w-8 sm:h-8 text-white ml-1" />}
          </button>
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-4">
          <div className="w-full cursor-pointer group/progress" onClick={handleSeek}>
            <div className="bg-gray-500/50 h-1 group-hover/progress:h-2 transition-all duration-200 rounded-full">
              <div className="bg-gray-400/70 h-full rounded-full" style={{ width: `${(buffered / duration) * 100}%` }} />
              <div className="bg-[#E50914] h-full rounded-full -mt-1 group-hover/progress:-mt-2" style={{ width: `${(currentTime / duration) * 100}%` }} />
            </div>
          </div>
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center gap-2 sm:gap-4">
              <button onClick={togglePlay} className="text-white">{isPlaying ? <Pause className="w-5 h-5 sm:w-6 sm:h-6" /> : <Play className="w-5 h-5 sm:w-6 sm:h-6" />}</button>
              <button onClick={() => skip(-10)} className="text-white hidden sm:block"><SkipBack className="w-5 h-5" /></button>
              <button onClick={() => skip(10)} className="text-white hidden sm:block"><SkipForward className="w-5 h-5" /></button>
              <div className="flex items-center group/volume">
                <button onClick={toggleMute} className="text-white">{isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}</button>
                <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(e) => handleVolumeChange(parseFloat(e.target.value))} className="w-0 group-hover/volume:w-20 h-2 accent-[#E50914] transition-all duration-300 ml-1" />
              </div>
              <span className="text-white text-xs sm:text-sm">{formatTime(currentTime)} / {formatTime(duration)}</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="relative">
                <button onClick={() => setShowSettings(!showSettings)} className="text-white"><Settings className="w-5 h-5" /></button>
                {showSettings && (
                  <div className="absolute bottom-full right-0 mb-2 bg-black/90 rounded-lg p-3 min-w-[150px]">
                    <label className="text-white text-sm block mb-1">Quality</label>
                    <select value={selectedQuality} onChange={(e) => setSelectedQuality(e.target.value)} className="w-full bg-gray-800 text-white rounded px-2 py-1 text-sm">
                      {videoSources.map(s => <option key={s.quality} value={s.quality}>{s.quality}</option>)}
                    </select>
                  </div>
                )}
              </div>
              <button onClick={toggleFullscreen} className="text-white">{isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const EpisodeList = ({ episodes, currentEpisode, onEpisodeSelect, loading }) => (
  <div className="bg-[#18181B] rounded-lg p-2 sm:p-4">
    <h3 className="text-white font-semibold text-lg mb-4 px-2">Episodes ({episodes.length})</h3>
    {loading ? <LoadingSpinner /> : (
      <div className="space-y-2 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
        {episodes.map(ep => (
          <div key={ep.id} onClick={() => onEpisodeSelect(ep)} className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${currentEpisode?.id === ep.id ? 'bg-[#E50914]/20' : 'hover:bg-gray-800'}`}>
            <div className="w-10 text-center text-gray-400 font-bold">{ep.number}</div>
            <img src={ep.thumbnail} alt={ep.title} className="w-24 h-14 object-cover rounded" onError={(e) => e.target.src = `https://via.placeholder.com/96x54?text=EP+${ep.number}`} />
            <div className="flex-1">
              <h4 className="text-white font-medium text-sm line-clamp-1">{ep.title}</h4>
              <p className="text-gray-400 text-xs">{Math.floor(ep.duration / 60)} min</p>
            </div>
            {ep.isWatched && <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />}
          </div>
        ))}
      </div>
    )}
  </div>
);

const Comments = ({ animeId, episodeNumber }) => {
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    useEffect(() => {
        // Mock loading comments
        setComments([
            { id: 1, user: 'AnimeFan123', content: 'Amazing episode!', timestamp: '2 hours ago', likes: 15 },
            { id: 2, user: 'OtakuMaster', content: 'This series is a masterpiece.', timestamp: '5 hours ago', likes: 8 }
        ]);
    }, [animeId, episodeNumber]);
    const handleSubmit = (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;
        setComments(prev => [{ id: Date.now(), user: 'You', content: newComment, timestamp: 'Just now', likes: 0 }, ...prev]);
        setNewComment('');
    };
    return (
        <div className="bg-[#18181B] rounded-lg p-4">
            <h3 className="text-white font-semibold text-lg mb-4">Comments</h3>
            <form onSubmit={handleSubmit} className="flex gap-2 mb-4">
                <input value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="Add a comment..." className="w-full bg-gray-800 border border-gray-600 rounded-lg p-2 text-white" />
                <button type="submit" className="bg-[#E50914] hover:bg-red-700 text-white px-4 rounded-lg">Post</button>
            </form>
            <div className="space-y-4">
                {comments.map(c => <div key={c.id}><p className="font-semibold text-white">{c.user} <span className="text-xs text-gray-400">{c.timestamp}</span></p><p className="text-gray-300">{c.content}</p></div>)}
            </div>
        </div>
    );
};

const VideoPlayerPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const animeId = searchParams.get('id');
  const episodeNumber = parseInt(searchParams.get('episode') || '1');
  
  const [animeDetails, setAnimeDetails] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [currentEpisode, setCurrentEpisode] = useState(null);
  const [videoSources, setVideoSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [watchProgress, setWatchProgress] = useState(0);
  const [error, setError] = useState(null);
  
  const loadEpisodeData = useCallback(async (episode) => {
    try {
      setEpisodesLoading(true);
      const [sources, progress] = await Promise.all([
        VideoPlayerApiService.getVideoSources(animeId, episode.number),
        VideoPlayerApiService.getWatchProgress(animeId, episode.number)
      ]);
      setVideoSources(sources.sources || []);
      setWatchProgress(progress || 0);
    } catch (err) {
      setError('Failed to load episode data.');
    } finally {
      setEpisodesLoading(false);
    }
  }, [animeId]);

  useEffect(() => {
    const loadData = async () => {
      if (!animeId) return;
      try {
        setLoading(true);
        const [details, episodesData] = await Promise.all([
          VideoPlayerApiService.getAnimeDetails(animeId),
          VideoPlayerApiService.getEpisodes(animeId)
        ]);
        setAnimeDetails(details);
        setEpisodes(episodesData);
        const episode = episodesData.find(ep => ep.number === episodeNumber) || episodesData[0];
        if (episode) {
          setCurrentEpisode(episode);
          await loadEpisodeData(episode);
        }
      } catch (err) {
        setError('Failed to load page data.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [animeId, episodeNumber, loadEpisodeData]);

  const handleEpisodeSelect = (episode) => {
    router.push(`/watch?id=${animeId}&episode=${episode.number}`);
  };

  const handleTimeUpdate = useCallback((currentTime, duration) => {
    if (Math.floor(currentTime) % 10 === 0) {
      VideoPlayerApiService.updateWatchProgress(animeId, currentEpisode?.number, currentTime, duration);
    }
  }, [animeId, currentEpisode]);

  const handleVideoEnded = useCallback(() => {
    if (currentEpisode) {
      VideoPlayerApiService.markEpisodeWatched(animeId, currentEpisode.number);
      const nextEpisode = episodes.find(ep => ep.number === currentEpisode.number + 1);
      if (nextEpisode) handleEpisodeSelect(nextEpisode);
    }
  }, [animeId, currentEpisode, episodes]);

  if (loading) return <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center"><LoadingSpinner /></div>;
  if (error) return <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center text-white"><AlertCircle className="w-8 h-8 mr-2 text-red-500" /> {error}</div>;

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white">
      <style jsx global>{`.custom-scrollbar::-webkit-scrollbar{width:6px;}.custom-scrollbar::-webkit-scrollbar-track{background:#2d2d2d;border-radius:10px;}.custom-scrollbar::-webkit-scrollbar-thumb{background:#555;border-radius:10px;}`}</style>
      <header className="bg-[#18181B] border-b border-gray-800 sticky top-0 z-40">
        <div className="max-w-8xl mx-auto px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => router.back()} className="text-gray-400 hover:text-white"><ChevronLeft className="w-6 h-6" /></button>
              <div className="text-[#E50914] font-bold text-xl sm:text-2xl cursor-pointer" onClick={() => router.push('/')}>sakuraTV</div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-8xl mx-auto px-4 sm:px-6 py-4 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 xl:col-span-9">
            <div className="aspect-video bg-black rounded-lg overflow-hidden mb-4">
              {episodesLoading ? <div className="w-full h-full flex items-center justify-center"><LoadingSpinner /></div> : 
                <CustomVideoPlayer videoSources={videoSources} subtitles={[]} onTimeUpdate={handleTimeUpdate} onEnded={handleVideoEnded} startTime={watchProgress} />
              }
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
              <h2 className="text-lg sm:text-xl font-bold text-white text-center sm:text-left order-2 sm:order-1">
                {currentEpisode ? `Ep ${currentEpisode.number}: ${currentEpisode.title}` : 'Loading...'}
              </h2>
              <div className="flex items-center gap-2 order-1 sm:order-2 w-full sm:w-auto">
                <button onClick={() => { const prev = episodes.find(e => e.number === currentEpisode.number - 1); if(prev) handleEpisodeSelect(prev); }} disabled={currentEpisode?.number === 1} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-white px-3 py-2 rounded-lg"><ChevronLeft className="w-4 h-4" /> <span className="hidden md:inline">Prev</span></button>
                <button onClick={() => { const next = episodes.find(e => e.number === currentEpisode.number + 1); if(next) handleEpisodeSelect(next); }} disabled={currentEpisode?.number === episodes.length} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-white px-3 py-2 rounded-lg"><span className="hidden md:inline">Next</span> <ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="bg-[#18181B] rounded-lg p-4">
              <h1 className="text-2xl font-bold mb-2">{animeDetails?.title}</h1>
              <p className="text-gray-400 text-sm line-clamp-3">{animeDetails?.description}</p>
            </div>
          </div>
          <div className="lg:col-span-4 xl:col-span-3">
            <div className="sticky top-20">
              <EpisodeList episodes={episodes} currentEpisode={currentEpisode} onEpisodeSelect={handleEpisodeSelect} loading={loading} />
            </div>
          </div>
        </div>
        <div className="mt-8">
            <Comments animeId={animeId} episodeNumber={episodeNumber} />
        </div>
      </div>
    </div>
  );
};

export default VideoPlayerPage;
