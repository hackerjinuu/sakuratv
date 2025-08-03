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

// Updated Video Player API Service for your data structure
class VideoPlayerApiService {
  static baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/anime';

  static async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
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
      // Get anime details which includes episodes array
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
      // Get anime details first
      const data = await this.request(`/${animeId}`);
      const episode = data.episodes?.find(ep => ep.number === episodeNumber);
      
      if (!episode || !episode.video_url) {
        throw new Error('Episode not found or no video URL');
      }

      // Return video sources based on your data structure
      return {
        sources: [
          {
            quality: '1080p',
            url: episode.video_url,
            server: 'Primary Server'
          }
        ],
        subtitles: [
          // Add subtitle URLs if you have them
          // { language: 'English', url: episode.subtitle_url }
        ]
      };
    } catch (error) {
      console.error('Failed to fetch video sources:', error);
      // Return fallback for testing
      return {
        sources: [
          {
            quality: '1080p',
            url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
            server: 'Fallback Server'
          }
        ],
        subtitles: []
      };
    }
  }

  static async updateWatchProgress(animeId, episodeNumber, currentTime, duration) {
    try {
      await this.request(`/${animeId}/episode/${episodeNumber}/progress`, {
        method: 'POST',
        body: JSON.stringify({ 
          currentTime, 
          duration,
          progress: (currentTime / duration) * 100
        }),
      });
    } catch (error) {
      console.error('Failed to save watch progress:', error);
    }
  }

  static async markEpisodeWatched(animeId, episodeNumber) {
    try {
      await this.request(`/${animeId}/episode/${episodeNumber}/watched`, {
        method: 'POST',
      });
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

  static async addToWatchlist(animeId) {
    try {
      await this.request(`/${animeId}/watchlist`, {
        method: 'POST',
      });
    } catch (error) {
      console.error('Failed to add to watchlist:', error);
    }
  }

  static async removeFromWatchlist(animeId) {
    try {
      await this.request(`/${animeId}/watchlist`, {
        method: 'DELETE',
      });
    } catch (error) {
      console.error('Failed to remove from watchlist:', error);
    }
  }

  // Data normalization methods for your structure
  static normalizeAnimeData(data) {
    return {
      id: data._id, // Using _id
      title: data.title,
      description: data.description,
      totalEpisodes: data.episodes ? data.episodes.length : 0,
      images: {
        poster: data.poster_url, // Using poster_url
        banner: data.banner_url || data.poster_url // Use banner_url if available, fallback to poster
      },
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
      video_url: episode.video_url, // Keep original video_url
      description: episode.description || `Episode ${episode.number}`,
      duration: episode.duration || 1440, // 24 minutes in seconds
      thumbnail: episode.thumbnail || `https://via.placeholder.com/300x169?text=Episode+${episode.number}`,
      airDate: episode.airDate || new Date().toISOString(),
      isWatched: episode.isWatched || false,
      progress: episode.progress || 0
    };
  }
}

// Custom hooks from home page
const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    if (typeof window === 'undefined') {
        return initialValue;
    }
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

// Loading spinner component matching home page
const LoadingSpinner = () => (
  <div className="flex items-center justify-center p-8">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#E50914]"></div>
  </div>
);

// Notification Panel from home page
const NotificationPanel = ({ isOpen, onClose, notifications }) => {
  if (!isOpen) return null;
  return (
    <div className="absolute top-full right-0 mt-2 w-80 bg-[#18181B] border border-gray-700 rounded-lg shadow-xl z-40">
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-white">Notifications</h3>
          <button className="text-gray-400 hover:text-white text-sm">Mark all read</button>
        </div>
      </div>
      <div className="max-h-80 overflow-y-auto">
        {notifications && notifications.length > 0 ? (
          notifications.map((notif, index) => (
            <div key={index} className="p-4 border-b border-gray-800 hover:bg-[#0B0B0B] cursor-pointer">
              <div className="flex gap-3">
                <div className="w-2 h-2 bg-[#E50914] rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <p className="text-white text-sm font-medium">New episode available</p>
                  <p className="text-gray-400 text-xs mt-1">Your favorite anime has a new episode</p>
                  <p className="text-gray-500 text-xs mt-2">2 hours ago</p>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="p-8 text-center text-gray-400">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No new notifications</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Sidebar from home page
const Sidebar = ({ isOpen, onClose }) => {
  return (
    <>
      <div
        className={`fixed inset-0 bg-black/60 z-50 transition-opacity duration-300 md:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      <div className={`fixed top-0 left-0 h-full w-64 bg-[#18181B] shadow-xl z-50 transform transition-transform duration-300 md:hidden ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-8">
            <div className="text-[#E50914] font-bold text-2xl">sakuraTV</div>
            <button onClick={onClose} className="text-gray-400 hover:text-white">
              <X className="w-6 h-6" />
            </button>
          </div>
          <nav className="flex flex-col gap-4">
            <a href="/" className="text-lg text-gray-300 hover:text-white transition-colors">Home</a>
            <a href="/anime-list" className="text-lg text-gray-300 hover:text-white transition-colors">Anime List</a>
            <a href="#" className="text-lg text-gray-300 hover:text-white transition-colors">Movies</a>
          </nav>
        </div>
      </div>
    </>
  );
};

// Custom Video Player Component
const CustomVideoPlayer = ({ videoSources, subtitles, onTimeUpdate, onEnded, startTime = 0 }) => {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(startTime);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [selectedQuality, setSelectedQuality] = useState(videoSources[0]?.quality || '720p');
  const [selectedSubtitle, setSelectedSubtitle] = useState('off');
  const [showSettings, setShowSettings] = useState(false);
  const [buffered, setBuffered] = useState(0);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
      if (startTime > 0 && !isInitialized) {
        video.currentTime = startTime;
        setIsInitialized(true);
      }
    };

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      onTimeUpdate?.(video.currentTime, video.duration);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      onEnded?.();
    };

    const handleProgress = () => {
      if (video.buffered.length > 0) {
        setBuffered(video.buffered.end(video.buffered.length - 1));
      }
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('progress', handleProgress);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('progress', handleProgress);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
    };
  }, [onTimeUpdate, onEnded, startTime, isInitialized]);

  // Update video source when quality changes
  useEffect(() => {
    const video = videoRef.current;
    if (video && videoSources.length > 0) {
      const currentTimeBackup = video.currentTime;
      const wasPlaying = !video.paused;
      
      const newSource = videoSources.find(s => s.quality === selectedQuality);
      if (newSource && video.src !== newSource.url) {
        video.src = newSource.url;
        video.addEventListener('loadedmetadata', () => {
          video.currentTime = currentTimeBackup;
          if (wasPlaying) {
            video.play().catch(console.error);
          }
        }, { once: true });
      }
    }
  }, [selectedQuality, videoSources]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (video.paused) {
      video.play().catch(console.error);
    } else {
      video.pause();
    }
  };

  const handleSeek = (e) => {
    const video = videoRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    video.currentTime = pos * duration;
  };

  const handleVolumeChange = (newVolume) => {
    const video = videoRef.current;
    setVolume(newVolume);
    video.volume = newVolume;
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (isMuted) {
      video.volume = volume;
      setIsMuted(false);
    } else {
      video.volume = 0;
      setIsMuted(true);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      videoRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const skip = (seconds) => {
    const video = videoRef.current;
    video.currentTime = Math.max(0, Math.min(video.currentTime + seconds, duration));
  };

  const formatTime = (time) => {
    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = Math.floor(time % 60);
    return hours > 0 
      ? `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
      : `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Auto-hide controls
  useEffect(() => {
    let timeout;
    const resetTimeout = () => {
      setShowControls(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => setShowControls(false), 3000);
    };

    const video = videoRef.current;
    if (video) {
      video.addEventListener('mousemove', resetTimeout);
      video.addEventListener('click', resetTimeout);
    }

    return () => {
      clearTimeout(timeout);
      if (video) {
        video.removeEventListener('mousemove', resetTimeout);
        video.removeEventListener('click', resetTimeout);
      }
    };
  }, []);

  if (!videoSources || videoSources.length === 0) {
    return (
      <div className="w-full h-full bg-black flex items-center justify-center">
        <div className="text-white text-center">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-400" />
          <p className="text-lg font-medium">No video sources available</p>
          <p className="text-gray-400">Please try again later</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative group bg-black">
      <video
        ref={videoRef}
        className="w-full h-full"
        src={videoSources.find(s => s.quality === selectedQuality)?.url}
        onClick={togglePlay}
        crossOrigin="anonymous"
      />
      
      {/* Controls Overlay */}
      <div className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
        {/* Center Play Button */}
        <div className="absolute inset-0 flex items-center justify-center">
          <button
            onClick={togglePlay}
            className="bg-black/50 hover:bg-black/70 rounded-full p-4 transition-all duration-200 hover:scale-110"
          >
            {isPlaying ? <Pause className="w-8 h-8 text-white" /> : <Play className="w-8 h-8 text-white ml-1" />}
          </button>
        </div>

        {/* Bottom Controls */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          {/* Progress Bar */}
          <div className="mb-4">
            <div 
              className="w-full h-2 bg-gray-600 rounded-full cursor-pointer hover:h-3 transition-all"
              onClick={handleSeek}
            >
              <div className="h-full bg-gray-500 rounded-full" style={{ width: `${(buffered / duration) * 100}%` }} />
              <div className="h-full bg-[#E50914] rounded-full -mt-2" style={{ width: `${(currentTime / duration) * 100}%` }} />
            </div>
          </div>

          {/* Control Buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={togglePlay} className="text-white hover:text-[#E50914] transition-colors">
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
              </button>
              
              <button onClick={() => skip(-10)} className="text-white hover:text-[#E50914] transition-colors">
                <SkipBack className="w-5 h-5" />
              </button>
              
              <button onClick={() => skip(10)} className="text-white hover:text-[#E50914] transition-colors">
                <SkipForward className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2">
                <button onClick={toggleMute} className="text-white hover:text-[#E50914] transition-colors">
                  {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-20 accent-[#E50914]"
                />
              </div>

              <span className="text-white text-sm">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <button 
                  onClick={() => setShowSettings(!showSettings)}
                  className="text-white hover:text-[#E50914] transition-colors"
                >
                  <Settings className="w-5 h-5" />
                </button>
                
                {showSettings && (
                  <div className="absolute bottom-8 right-0 bg-black/90 rounded-lg p-4 min-w-48">
                    <div className="mb-4">
                      <label className="text-white text-sm font-medium block mb-2">Quality</label>
                      <select 
                        value={selectedQuality}
                        onChange={(e) => setSelectedQuality(e.target.value)}
                        className="w-full bg-gray-800 text-white rounded px-3 py-1 text-sm"
                      >
                        {videoSources.map(source => (
                          <option key={source.quality} value={source.quality}>
                            {source.quality} ({source.server})
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label className="text-white text-sm font-medium block mb-2">Subtitles</label>
                      <select 
                        value={selectedSubtitle}
                        onChange={(e) => setSelectedSubtitle(e.target.value)}
                        className="w-full bg-gray-800 text-white rounded px-3 py-1 text-sm"
                      >
                        <option value="off">Off</option>
                        {subtitles.map(sub => (
                          <option key={sub.language} value={sub.language}>
                            {sub.language}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <button className="text-white hover:text-[#E50914] transition-colors">
                <Subtitles className="w-5 h-5" />
              </button>

              <button onClick={toggleFullscreen} className="text-white hover:text-[#E50914] transition-colors">
                {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Episode List Component matching home page style
const EpisodeList = ({ episodes, currentEpisode, onEpisodeSelect, loading }) => {
  return (
    <div className="bg-[#18181B] rounded-lg p-4">
      <h3 className="text-white font-semibold text-lg mb-4">Episodes ({episodes.length})</h3>
      {loading ? (
        <LoadingSpinner />
      ) : episodes.length > 0 ? (
        <div className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar">
          {episodes.map((episode) => (
            <div
              key={episode.id}
              onClick={() => onEpisodeSelect(episode)}
              className={`flex items-center gap-4 p-3 rounded-lg cursor-pointer transition-colors ${
                currentEpisode?.id === episode.id 
                  ? 'bg-[#E50914]/20 border border-[#E50914]/50' 
                  : 'hover:bg-gray-800'
              }`}
            >
              <div className="relative">
                <img 
                  src={episode.thumbnail} 
                  alt={episode.title}
                  className="w-20 h-12 object-cover rounded"
                  onError={(e) => {
                    e.target.src = `https://via.placeholder.com/80x48?text=EP+${episode.number}`;
                  }}
                />
                {episode.isWatched && (
                  <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-1">
                    <CheckCircle className="w-3 h-3 text-white" />
                  </div>
                )}
                {episode.progress > 0 && episode.progress < 100 && (
                  <div className="absolute bottom-1 left-1 right-1">
                    <div className="bg-black/60 rounded-full h-1">
                      <div 
                        className="bg-[#E50914] rounded-full h-1" 
                        style={{ width: `${episode.progress}%` }} 
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex-1">
                <h4 className="text-white font-medium">{episode.title}</h4>
                <p className="text-gray-400 text-sm line-clamp-2">{episode.description}</p>
                <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                  <Clock className="w-3 h-3" />
                  <span>{Math.floor(episode.duration / 60)} min</span>
                  <Calendar className="w-3 h-3 ml-2" />
                  <span>{new Date(episode.airDate).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="text-gray-400">
                <span className="text-sm">EP {episode.number}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-400">
          <p>No episodes available</p>
        </div>
      )}
    </div>
  );
};

// Comments Component matching home page style
const Comments = ({ animeId, episodeNumber }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);

  // Load comments (placeholder - implement API call)
  useEffect(() => {
    const loadComments = async () => {
      // TODO: Implement API call to load comments
      setComments([
        {
          id: 1,
          user: 'AnimeFan123',
          content: 'Amazing episode! The animation quality is incredible.',
          timestamp: '2 hours ago',
          likes: 15,
          replies: 3
        },
        {
          id: 2,
          user: 'OtakuMaster',
          content: 'This series just keeps getting better and better!',
          timestamp: '5 hours ago',
          likes: 8,
          replies: 1
        }
      ]);
    };
    loadComments();
  }, [animeId, episodeNumber]);

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setLoading(true);
    try {
      // TODO: Implement API call to submit comment
      const comment = {
        id: Date.now(),
        user: 'You',
        content: newComment,
        timestamp: 'Just now',
        likes: 0,
        replies: 0
      };
      setComments(prev => [comment, ...prev]);
      setNewComment('');
    } catch (error) {
      console.error('Failed to submit comment:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#18181B] rounded-lg p-4">
      <h3 className="text-white font-semibold text-lg mb-4 flex items-center gap-2">
        <MessageCircle className="w-5 h-5" />
        Comments ({comments.length})
      </h3>
      
      <form onSubmit={handleSubmitComment} className="mb-4">
        <textarea
          placeholder="Add a comment..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 text-white resize-none focus:outline-none focus:border-[#E50914]"
          rows="3"
        />
        <button 
          type="submit"
          disabled={loading || !newComment.trim()}
          className="mt-2 bg-[#E50914] hover:bg-red-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
        >
          {loading ? 'Posting...' : 'Post Comment'}
        </button>
      </form>

      <div className="space-y-4">
        {comments.map((comment) => (
          <div key={comment.id} className="border-b border-gray-700 pb-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium">
                  {comment.user.charAt(0)}
                </span>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-white font-medium">{comment.user}</span>
                  <span className="text-gray-500 text-sm">{comment.timestamp}</span>
                </div>
                <p className="text-gray-300 mb-2">{comment.content}</p>
                <div className="flex items-center gap-4 text-sm">
                  <button className="flex items-center gap-1 text-gray-400 hover:text-[#E50914] transition-colors">
                    <ThumbsUp className="w-4 h-4" />
                    <span>{comment.likes}</span>
                  </button>
                  <button className="text-gray-400 hover:text-white transition-colors">
                    Reply ({comment.replies})
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Main Video Player Page Component
const VideoPlayerPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // URL Parameters
  const animeId = searchParams.get('id') || '1';
  const episodeNumber = parseInt(searchParams.get('episode') || '1');
  
  // State matching home page patterns
  const [animeDetails, setAnimeDetails] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [currentEpisode, setCurrentEpisode] = useState(null);
  const [videoSources, setVideoSources] = useState([]);
  const [subtitles, setSubtitles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('episodes');
  const [watchProgress, setWatchProgress] = useState(0);
  const [error, setError] = useState(null);
  
  // UI state from home page
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchPanelOpen, setSearchPanelOpen] = useState(false);
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);
  
  // User preferences from home page
  const [watchlist, setWatchlist] = useLocalStorage('watchlist', []);
  const [favorites, setFavorites] = useLocalStorage('favorites', []);
  const [theme, setTheme] = useLocalStorage('theme', 'dark');
  
  // Refs
  const notificationRef = useRef(null);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Load anime details and episodes
        const [details, episodesData] = await Promise.allSettled([
          VideoPlayerApiService.getAnimeDetails(animeId),
          VideoPlayerApiService.getEpisodes(animeId)
        ]);
        
        if (details.status === 'fulfilled') {
          setAnimeDetails(details.value);
        } else {
          console.error('Failed to load anime details:', details.reason);
        }

        if (episodesData.status === 'fulfilled') {
          setEpisodes(episodesData.value);
          
          // Set current episode
          const episode = episodesData.value.find(ep => ep.number === episodeNumber) || episodesData.value[0];
          if (episode) {
            setCurrentEpisode(episode);
            
            // Load video sources and watch progress
            await loadEpisodeData(episode);
          }
        } else {
          console.error('Failed to load episodes:', episodesData.reason);
          setEpisodes([]);
        }
        
      } catch (error) {
        console.error('Error loading video player data:', error);
        setError('Failed to load video data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [animeId, episodeNumber]);

  const loadEpisodeData = async (episode) => {
    try {
      const [sources, progress] = await Promise.allSettled([
        VideoPlayerApiService.getVideoSources(animeId, episode.number),
        VideoPlayerApiService.getWatchProgress(animeId, episode.number)
      ]);

      if (sources.status === 'fulfilled') {
        setVideoSources(sources.value.sources || []);
        setSubtitles(sources.value.subtitles || []);
      } else {
        console.error('Failed to load video sources:', sources.reason);
        setVideoSources([]);
        setSubtitles([]);
      }

      if (progress.status === 'fulfilled') {
        setWatchProgress(progress.value || 0);
      } else {
        setWatchProgress(0);
      }
    } catch (error) {
      console.error('Error loading episode data:', error);
    }
  };

  const handleEpisodeSelect = async (episode) => {
    setCurrentEpisode(episode);
    setEpisodesLoading(true);
    
    // Update URL without page reload
    const newUrl = `/watch?id=${animeId}&episode=${episode.number}`;
    window.history.pushState({}, '', newUrl);
    
    try {
      await loadEpisodeData(episode);
    } catch (error) {
      console.error('Error loading episode sources:', error);
      setError('Failed to load episode. Please try again.');
    } finally {
      setEpisodesLoading(false);
    }
  };

  const handleTimeUpdate = useCallback((currentTime, duration) => {
    // Save watch progress every 10 seconds
    if (Math.floor(currentTime) % 10 === 0 && currentTime > 0) {
      VideoPlayerApiService.updateWatchProgress(animeId, currentEpisode?.number, currentTime, duration);
    }
  }, [animeId, currentEpisode]);

  const handleVideoEnded = useCallback(() => {
    // Mark current episode as watched
    if (currentEpisode) {
      VideoPlayerApiService.markEpisodeWatched(animeId, currentEpisode.number);
      
      // Update local state
      setEpisodes(prev => prev.map(ep => 
        ep.id === currentEpisode.id 
          ? { ...ep, isWatched: true, progress: 100 }
          : ep
      ));
      
      // Auto-play next episode
      const nextEpisode = episodes.find(ep => ep.number === currentEpisode.number + 1);
      if (nextEpisode) {
        handleEpisodeSelect(nextEpisode);
      }
    }
  }, [animeId, currentEpisode, episodes]);

  const toggleWatchlist = async (animeId) => {
    try {
      if (watchlist.includes(animeId)) {
        await VideoPlayerApiService.removeFromWatchlist(animeId);
        setWatchlist(prev => prev.filter(id => id !== animeId));
      } else {
        await VideoPlayerApiService.addToWatchlist(animeId);
        setWatchlist(prev => [...prev, animeId]);
      }
    } catch (error) {
      console.error('Failed to update watchlist:', error);
      // Fallback to local storage only
      setWatchlist(prev => 
        prev.includes(animeId) 
          ? prev.filter(id => id !== animeId) 
          : [...prev, animeId]
      );
    }
  };

  // Click outside handler for notifications
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setNotificationPanelOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard shortcuts from home page
  useEffect(() => {
    const handleKeyPress = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === '/')) {
        e.preventDefault();
        setSearchPanelOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchPanelOpen(false);
        setNotificationPanelOpen(false);
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#E50914] mx-auto mb-4"></div>
          <p className="text-white">Loading video...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-white text-xl font-semibold mb-2">Something went wrong</h2>
          <p className="text-gray-400 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-[#E50914] hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white">
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #2d2d2d;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #555;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #777;
        }
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .line-clamp-3 {
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
      
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      {/* Header matching home page */}
      <header className="bg-[#18181B] border-b border-gray-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setSidebarOpen(!sidebarOpen)} 
                  className="text-gray-400 hover:text-white md:hidden"
                >
                  <Menu className="w-6 h-6" />
                </button>
                <button 
                  onClick={() => router.push('/')}
                  className="text-[#E50914] font-bold text-2xl hover:opacity-80 transition-opacity"
                >
                  sakuraTV
                </button>
              </div>
              <nav className="hidden md:flex items-center gap-6">
                <a href="/" className="text-gray-300 hover:text-white transition-colors">Home</a>
                <a href="/anime-list" className="text-gray-300 hover:text-white transition-colors">Anime List</a>
                <a href="#" className="text-gray-300 hover:text-white transition-colors">Movies</a>
              </nav>
            </div>
            
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setSearchPanelOpen(true)} 
                className="text-gray-400 hover:text-white transition-colors flex items-center gap-2"
              >
                <Search className="w-5 h-5" />
                <span className="hidden lg:inline text-sm">Search (Ctrl+K)</span>
              </button>
              <div className="relative" ref={notificationRef}>
                <button 
                  onClick={() => setNotificationPanelOpen(!notificationPanelOpen)} 
                  className="text-gray-400 hover:text-white transition-colors relative"
                >
                  <Bell className="w-5 h-5" />
                </button>
                <NotificationPanel 
                  isOpen={notificationPanelOpen} 
                  onClose={() => setNotificationPanelOpen(false)} 
                  notifications={[]} 
                />
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} 
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
              </div>
              <Login />
            </div>
          </div>
        </div>
      </header>

      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <a href="/" className="hover:text-white transition-colors">Home</a>
          <ChevronRight className="w-4 h-4" />
          <span className="text-white">{animeDetails?.title || 'Loading...'}</span>
          {currentEpisode && (
            <>
              <ChevronRight className="w-4 h-4" />
              <span className="text-white">Episode {currentEpisode.number}</span>
            </>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Video Player */}
          <div className="lg:col-span-2">
            <div className="aspect-video bg-black rounded-lg overflow-hidden mb-6">
              {episodesLoading ? (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#E50914] mx-auto mb-2"></div>
                    <p className="text-white">Loading episode...</p>
                  </div>
                </div>
              ) : (
                <CustomVideoPlayer
                  videoSources={videoSources}
                  subtitles={subtitles}
                  onTimeUpdate={handleTimeUpdate}
                  onEnded={handleVideoEnded}
                  startTime={watchProgress}
                />
              )}
            </div>

            {/* Episode Navigation */}
            <div className="flex items-center justify-between mb-6">
              <button 
                onClick={() => {
                  const prevEpisode = episodes.find(ep => ep.number === currentEpisode.number - 1);
                  if (prevEpisode) handleEpisodeSelect(prevEpisode);
                }}
                disabled={!currentEpisode || currentEpisode.number === 1}
                className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 disabled:bg-gray-800 disabled:opacity-50 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous Episode
              </button>
              
              <div className="text-center">
                <h2 className="text-lg font-semibold text-white">
                  {currentEpisode ? `Episode ${currentEpisode.number}: ${currentEpisode.title}` : 'Loading...'}
                </h2>
                <p className="text-gray-400 text-sm">
                  {animeDetails?.title}
                </p>
              </div>
              
              <button 
                onClick={() => {
                  const nextEpisode = episodes.find(ep => ep.number === currentEpisode.number + 1);
                  if (nextEpisode) handleEpisodeSelect(nextEpisode);
                }}
                disabled={!currentEpisode || currentEpisode.number === episodes.length}
                className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 disabled:bg-gray-800 disabled:opacity-50 text-white px-4 py-2 rounded-lg transition-colors"
              >
                Next Episode
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Anime Info */}
            {animeDetails && (
              <div className="bg-[#18181B] rounded-lg p-6 mb-6">
                <div className="flex items-start gap-4">
                  <img 
                    src={animeDetails.images.poster} 
                    alt={animeDetails.title}
                    className="w-24 h-32 object-cover rounded-lg"
                    onError={(e) => {
                      e.target.src = 'https://via.placeholder.com/96x128?text=No+Image';
                    }}
                  />
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <h2 className="text-2xl font-bold">{animeDetails.title}</h2>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => toggleWatchlist(animeDetails.id)}
                          className={`p-2 rounded-lg transition-colors ${
                            watchlist.includes(animeDetails.id) 
                              ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                              : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                          }`}
                        >
                          <Bookmark className="w-5 h-5" />
                        </button>
                        <button className="p-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors">
                          <Heart className="w-5 h-5" />
                        </button>
                        <button className="p-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors">
                          <Share2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 mb-3 text-sm text-gray-400">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-yellow-400 fill-current" />
                        <span>{animeDetails.rating}</span>
                      </div>
                      <span>{animeDetails.year}</span>
                      <span>{animeDetails.status}</span>
                      <span>{animeDetails.totalEpisodes} episodes</span>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {animeDetails.genres.map((genre, index) => (
                        <span key={index} className="px-2 py-1 bg-gray-700 rounded text-xs">
                          {genre.name || genre}
                        </span>
                      ))}
                    </div>
                    <p className="text-gray-300 line-clamp-3">{animeDetails.description}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Comments Section - Mobile */}
            <div className="lg:hidden">
              <Comments animeId={animeId} episodeNumber={currentEpisode?.number} />
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Tab Navigation */}
            <div className="bg-[#18181B] rounded-lg p-1">
              <div className="flex">
                <button
                  onClick={() => setActiveTab('episodes')}
                  className={`flex-1 px-4 py-2 rounded-md transition-colors flex items-center justify-center gap-2 ${
                    activeTab === 'episodes' 
                      ? 'bg-[#E50914] text-white' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Grid3X3 className="w-4 h-4" />
                  Episodes
                </button>
                <button
                  onClick={() => setActiveTab('comments')}
                  className={`flex-1 px-4 py-2 rounded-md transition-colors flex items-center justify-center gap-2 ${
                    activeTab === 'comments' 
                      ? 'bg-[#E50914] text-white' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <MessageCircle className="w-4 h-4" />
                  Comments
                </button>
              </div>
            </div>

            {/* Tab Content */}
            {activeTab === 'episodes' && (
              <EpisodeList 
                episodes={episodes}
                currentEpisode={currentEpisode}
                onEpisodeSelect={handleEpisodeSelect}
                loading={episodesLoading}
              />
            )}

            {activeTab === 'comments' && (
              <div className="hidden lg:block">
                <Comments animeId={animeId} episodeNumber={currentEpisode?.number} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer matching home page */}
      <footer className="bg-[#18181B] border-t border-gray-800 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-12 text-center">
          <p className="text-gray-500 text-sm">© 2025 sakuraTV. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default VideoPlayerPage;