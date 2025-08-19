'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Play, Heart, MessageCircle, Server, Users, Mic, Star, Send, ThumbsUp, MoreHorizontal, Flag, AlertCircle, Eye, EyeOff, Shield } from 'lucide-react';
import { getAuthToken, useProfileStore } from '@/lib/profileStore';

class VideoPlayerApiService {
  static baseUrl = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com/api';

  static async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const token = getAuthToken();
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };
    const response = await fetch(url, config);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: `HTTP error! status: ${response.status}` }));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }
    return response.json();
  }

  static async getAnimeWithEpisodes(animeId) {
    return this.request(`/anime/${animeId}`);
  }

  static async getComments(animeId, episodeNumber) {
    return this.request(`/anime/${animeId}/episode/${episodeNumber}/comments`);
  }
  
  static async getCharacters(animeId) {
    // This is a mock, replace with a real endpoint if available
    return new Promise(resolve => {
      setTimeout(() => {
        resolve([
          { id: 1, name: 'Monkey D. Luffy', image: 'https://placehold.co/100x140/E50914/ffffff?text=Luffy', role: 'Main Character', voiceActor: { name: 'Mayumi Tanaka', language: 'Japanese' } },
          { id: 2, name: 'Roronoa Zoro', image: 'https://placehold.co/100x140/1a1a1a/E50914?text=Zoro', role: 'Main Character', voiceActor: { name: 'Kazuya Nakai', language: 'Japanese' } }
        ]);
      }, 500);
    });
  }
}

const LoadingSpinner = ({ size = 'md' }) => {
  const sizeClasses = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };
  return (
    <div className="flex items-center justify-center p-4">
      <div className={`animate-spin rounded-full border-2 border-gray-300 border-t-[#E50914] ${sizeClasses[size]}`}></div>
    </div>
  );
};

const Skeleton = ({ className }) => (
    <div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />
);

const PageSkeleton = () => (
    <div className="min-h-screen bg-[#0B0B0B] text-white">
        <header className="bg-black/50 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-40">
            <div className="max-w-8xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-4">
                <Skeleton className="w-6 h-6" />
                <Skeleton className="w-32 h-8" />
            </div>
        </header>
        <div className="max-w-8xl mx-auto px-4 sm:px-6 py-6">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                <div className="xl:col-span-8">
                    <Skeleton className="aspect-video w-full rounded-xl mb-6" />
                    <Skeleton className="h-24 w-full rounded-xl mb-6" />
                    <div className="flex justify-between mb-6">
                        <Skeleton className="h-10 w-48 rounded-lg" />
                        <Skeleton className="h-10 w-48 rounded-lg" />
                    </div>
                    <Skeleton className="h-96 w-full rounded-xl" />
                </div>
                <div className="xl:col-span-4">
                    <Skeleton className="h-screen w-full rounded-xl" />
                </div>
            </div>
        </div>
    </div>
);

const VideoServerSelector = ({ servers, currentServer, onServerChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setIsOpen(!isOpen)} className="flex items-center gap-2 bg-[#18181B] hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors border border-gray-600">
        <Server className="w-4 h-4" />
        <span className="text-sm">Server {currentServer}</span>
        <ChevronRight className={`w-4 h-4 transform transition-transform ${isOpen ? 'rotate-90' : ''}`} />
      </button>
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 bg-[#18181B] border border-gray-600 rounded-lg shadow-lg z-50 min-w-[200px]">
          {servers.map((server) => (
            <button key={server.id} onClick={() => { onServerChange(server); setIsOpen(false); }} className={`w-full text-left px-4 py-3 hover:bg-gray-700 transition-colors border-b border-gray-700 last:border-b-0 ${currentServer === server.id ? 'bg-[#E50914]/20 text-[#E50914]' : 'text-white'}`}>
              <div className="flex items-center justify-between"><span className="font-medium">Server {server.id}</span><span className="text-xs text-gray-400">{server.quality}</span></div>
              <div className="text-xs text-gray-400 mt-1">{server.name}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const CommentItem = ({ comment, onReply, onLike, currentUserId }) => {
    const [showReplies, setShowReplies] = useState(false);
    const [showOptions, setShowOptions] = useState(false);
    const [isReplying, setIsReplying] = useState(false);
    const [replyContent, setReplyContent] = useState('');
    const [isReplySpoiler, setIsReplySpoiler] = useState(false);
  
    const handleReplySubmit = () => {
        if (replyContent.trim()) {
            onReply(comment._id, replyContent, isReplySpoiler);
            setReplyContent('');
            setIsReplying(false);
            setIsReplySpoiler(false);
        }
    };

    const SpoilerWrapper = ({ content, isSpoiler }) => {
        const [isVisible, setIsVisible] = useState(false);
        if (!isSpoiler || isVisible) {
            return <p className="text-gray-300 text-sm mb-3">{content}</p>;
        }
        return (
            <button onClick={() => setIsVisible(true)} className="w-full text-left bg-gray-800/50 p-3 rounded-lg border border-gray-700 hover:border-gray-600 transition-colors mb-3">
                <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-400 text-sm font-medium">Spoiler - Click to reveal</span>
                </div>
            </button>
        );
    };
  
    return (
      <div className="bg-[#18181B] rounded-lg p-4 border border-gray-700/30">
        <div className="flex items-start gap-3">
          <Image width={40} height={40} src={comment.userId.profileImage || `https://placehold.co/40x40/E50914/ffffff?text=${comment.userId.username[0].toUpperCase()}`} alt={comment.userId.username} className="w-10 h-10 rounded-full flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-white text-sm">{comment.userId.username}</h4>
                {comment.userId.displayTag && (
                    <span className={`text-white text-[10px] font-bold px-2 py-0.5 rounded-full ${comment.userId.displayTag.color}`}>
                        {comment.userId.displayTag.text === 'ADMIN' && <Shield size={10} className="inline-block mr-1" />}
                        {comment.userId.displayTag.text}
                    </span>
                )}
                <span className="text-gray-400 text-xs">{new Date(comment.createdAt).toLocaleString()}</span>
              </div>
              <div className="relative">
                <button onClick={() => setShowOptions(!showOptions)} className="text-gray-400 hover:text-white p-1"><MoreHorizontal className="w-4 h-4" /></button>
                {showOptions && <div className="absolute right-0 top-full mt-1 bg-[#18181B] border border-gray-600 rounded-lg shadow-lg z-10"><button className="flex items-center gap-2 px-3 py-2 text-gray-300 hover:text-white hover:bg-gray-700 w-full text-left"><Flag className="w-4 h-4" />Report</button></div>}
              </div>
            </div>
            <SpoilerWrapper content={comment.content} isSpoiler={comment.isSpoiler} />
            <div className="flex items-center gap-4">
              <button onClick={() => onLike(comment._id)} className={`flex items-center gap-2 ${comment.likes.includes(currentUserId) ? 'text-[#E50914]' : 'text-gray-400 hover:text-white'} transition-colors`}><ThumbsUp className="w-4 h-4" /><span className="text-sm">{comment.likes.length}</span></button>
              <button onClick={() => setIsReplying(!isReplying)} className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"><MessageCircle className="w-4 h-4" /><span className="text-sm">Reply</span></button>
              {comment.replies?.length > 0 && <button onClick={() => setShowReplies(!showReplies)} className="text-gray-400 hover:text-[#E50914] text-sm transition-colors">{showReplies ? 'Hide' : 'Show'} {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}</button>}
            </div>
            {isReplying && (
                <div className="mt-4 space-y-2">
                    <textarea value={replyContent} onChange={(e) => setReplyContent(e.target.value)} placeholder="Write a reply..." rows="2" className="w-full bg-gray-800/50 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#E50914]" />
                    <div className="flex justify-between items-center">
                        <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
                            <input type="checkbox" checked={isReplySpoiler} onChange={(e) => setIsReplySpoiler(e.target.checked)} className="accent-[#E50914] w-4 h-4 bg-gray-700 border-gray-600 rounded" />
                            Mark as spoiler
                        </label>
                        <button onClick={handleReplySubmit} className="bg-[#E50914] hover:bg-red-700 text-white px-3 py-2 rounded-lg transition-colors"><Send className="w-4 h-4" /></button>
                    </div>
                </div>
            )}
            {showReplies && comment.replies?.length > 0 && (
                <div className="mt-4 space-y-3 pl-4 border-l-2 border-gray-700/50">
                    {comment.replies.map(reply => (
                        <div key={reply._id} className="flex items-start gap-3">
                            <Image width={32} height={32} src={reply.userId.profileImage || `https://placehold.co/32x32/1a1a1a/E50914?text=${reply.userId.username[0].toUpperCase()}`} alt={reply.userId.username} className="w-8 h-8 rounded-full flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <h5 className="font-semibold text-white text-xs">{reply.userId.username}</h5>
                                    {reply.userId.displayTag && (
                                        <span className={`text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full ${reply.userId.displayTag.color}`}>
                                            {reply.userId.displayTag.text === 'ADMIN' && <Shield size={9} className="inline-block mr-0.5" />}
                                            {reply.userId.displayTag.text}
                                        </span>
                                    )}
                                    <span className="text-gray-500 text-xs">{new Date(reply.createdAt).toLocaleString()}</span>
                                </div>
                                <SpoilerWrapper content={reply.content} isSpoiler={reply.isSpoiler} />
                            </div>
                        </div>
                    ))}
                </div>
            )}
          </div>
        </div>
      </div>
    );
  };
  
  const CommentSection = ({ animeId, episodeNumber }) => {
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [isSpoiler, setIsSpoiler] = useState(false);
    const [loading, setLoading] = useState(true);
    const { isLoggedIn, user } = useProfileStore();
  
    useEffect(() => {
      if (animeId && episodeNumber) {
        const loadComments = async () => {
          setLoading(true);
          try {
            const data = await VideoPlayerApiService.getComments(animeId, episodeNumber);
            setComments(data.comments || []);
          } catch (error) {
            console.error('Error loading comments:', error);
          } finally {
            setLoading(false);
          }
        };
        loadComments();
      }
    }, [animeId, episodeNumber]);
  
    const handleSubmitComment = async (e) => {
      e.preventDefault();
      if (!newComment.trim() || !isLoggedIn) return;
  
      try {
        const data = await VideoPlayerApiService.request(`/anime/${animeId}/episode/${episodeNumber}/comments`, {
          method: 'POST', body: JSON.stringify({ content: newComment.trim(), isSpoiler }),
        });
        setComments([data.comment, ...comments]);
        setNewComment('');
        setIsSpoiler(false);
      } catch (error) {
        console.error('Error posting comment:', error);
      }
    };
  
    const handleLikeComment = async (commentId) => {
        if (!isLoggedIn) return;
        try {
            await VideoPlayerApiService.request(`/comments/${commentId}/like`, { method: 'POST' });
            setComments(comments.map(c => c._id === commentId ? { ...c, likes: c.likes.includes(user.id) ? c.likes.filter(id => id !== user.id) : [...c.likes, user.id] } : c));
        } catch (error) {
            console.error('Error liking comment:', error);
        }
    };

    const handleReply = async (commentId, content, isSpoiler) => {
        if (!isLoggedIn) return;
        try {
            const data = await VideoPlayerApiService.request(`/comments/${commentId}/replies`, {
                method: 'POST', body: JSON.stringify({ content, isSpoiler }),
            });
            setComments(comments.map(c => c._id === commentId ? data.comment : c));
        } catch (error) {
            console.error('Error posting reply:', error);
        }
    };
  
    return (
      <div className="bg-[#18181B] rounded-lg border border-gray-700/30">
        <div className="p-6">
          <h3 className="flex items-center gap-2 text-white font-semibold text-lg mb-6"><MessageCircle className="w-5 h-5" />Comments ({comments.length})</h3>
          {isLoggedIn ? (
            <form onSubmit={handleSubmitComment} className="mb-6">
              <div className="flex gap-3">
                <Image width={40} height={40} src={user?.profileImage || `https://placehold.co/40x40/E50914/ffffff?text=${user?.username?.[0]?.toUpperCase() || 'A'}`} alt="Your avatar" className="w-10 h-10 rounded-full flex-shrink-0" />
                <div className="flex-1">
                  <textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Add a comment..." rows="3" className="w-full bg-gray-800/50 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent resize-none" />
                  <div className="flex justify-between items-center mt-3">
                    <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
                        <input type="checkbox" checked={isSpoiler} onChange={(e) => setIsSpoiler(e.target.checked)} className="accent-[#E50914] w-4 h-4 bg-gray-700 border-gray-600 rounded" />
                        Mark as spoiler
                    </label>
                    <button type="submit" disabled={!newComment.trim()} className="flex items-center gap-2 bg-[#E50914] hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors"><Send className="w-4 h-4" />Comment</button>
                  </div>
                </div>
              </div>
            </form>
          ) : (
            <div className="bg-gray-800/30 border border-gray-600 rounded-lg p-4 mb-6 text-center"><p className="text-gray-400 mb-3">Please log in to comment</p><button className="bg-[#E50914] hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors">Sign In</button></div>
          )}
          {loading ? <LoadingSpinner /> : (
            <div className="space-y-4">
              {comments.length > 0 ? comments.map(comment => <CommentItem key={comment._id} comment={comment} onLike={handleLikeComment} onReply={handleReply} currentUserId={user?.id} />) : <div className="text-center py-8 text-gray-400"><MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" /><p>No comments yet. Be the first to comment!</p></div>}
            </div>
          )}
        </div>
      </div>
    );
  };

const CharacterCard = ({ character }) => (
  <div className="bg-[#18181B] rounded-lg border border-gray-700/30 p-4 hover:border-gray-600/50 transition-colors">
    <div className="flex gap-3">
      <Image width={64} height={80} src={character.image} alt={character.name} className="w-16 h-20 rounded-lg object-cover flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-white text-sm mb-1 line-clamp-1">{character.name}</h4>
        <p className="text-xs text-gray-400 mb-2">{character.role}</p>
        <div className="flex items-center gap-2"><Mic className="w-3 h-3 text-[#E50914]" /><div><p className="text-xs text-gray-300">{character.voiceActor.name}</p><p className="text-xs text-gray-500">{character.voiceActor.language}</p></div></div>
      </div>
    </div>
  </div>
);

const EpisodeList = ({ episodes, currentEpisodeNumber, onEpisodeSelect, loading }) => (
  <div className="bg-[#18181B] rounded-lg border border-gray-700/30">
    <div className="p-4 border-b border-gray-700/50"><h3 className="text-white font-semibold text-lg">Episodes ({episodes.length})</h3></div>
    {loading ? <LoadingSpinner /> : (
      <div className="p-2">
        <div className="space-y-2 max-h-[500px] overflow-y-auto custom-scrollbar">
          {episodes.map((ep) => (
            <div key={ep.episode_number} onClick={() => onEpisodeSelect(ep)} className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all duration-200 ${currentEpisodeNumber === ep.episode_number ? 'bg-[#E50914]/20 border border-[#E50914]/30' : 'hover:bg-gray-800/50 border border-transparent'}`}>
              <div className="flex items-center justify-center w-10 h-10 bg-gray-800 rounded-lg flex-shrink-0">{currentEpisodeNumber === ep.episode_number ? <Play className="w-4 h-4 text-[#E50914]" /> : <span className="text-gray-400 font-bold text-sm">{ep.episode_number}</span>}</div>
              <div className="flex-1 min-w-0"><h4 className="text-white font-medium text-sm line-clamp-1 mb-1">{ep.title}</h4><p className="text-gray-400 text-xs">{ep.duration_seconds ? `${Math.floor(ep.duration_seconds / 60)} min` : 'Duration: N/A'}</p></div>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
);

const VideoPlayerPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const animeId = searchParams.get('id');
  const episodeNumberParam = parseInt(searchParams.get('episode') || '1');

  const [animeDetails, setAnimeDetails] = useState(null);
  const [currentEpisode, setCurrentEpisode] = useState(null);
  const [characters, setCharacters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentServer, setCurrentServer] = useState(1);
  const { isLoggedIn, favorites, toggleFavorites } = useProfileStore();

  const videoServers = [ { id: 1, name: 'Doodstream', quality: '1080p' }, { id: 2, name: 'StreamSB', quality: '720p' }, { id: 3, name: 'Mixdrop', quality: '1080p' }, { id: 4, name: 'UpCloud', quality: '720p' }];

  useEffect(() => {
    const loadData = async () => {
      if (!animeId) { setError("Anime ID is missing."); setLoading(false); return; }
      try {
        setLoading(true); setError(null);
        const [animeData, charactersData] = await Promise.all([ VideoPlayerApiService.getAnimeWithEpisodes(animeId), VideoPlayerApiService.getCharacters(animeId) ]);
        setAnimeDetails(animeData); setCharacters(charactersData);
        const episodeToPlay = animeData.episodes_list?.find(ep => ep.episode_number === episodeNumberParam) || animeData.episodes_list?.[0];
        if (episodeToPlay) { setCurrentEpisode(episodeToPlay); } else { setError("Episode not found."); }
      } catch (err) { setError(err.message || 'Failed to load page data.'); } finally { setLoading(false); }
    };
    loadData();
  }, [animeId, episodeNumberParam]);

  const handleEpisodeSelect = (episode) => { router.push(`/watch?id=${animeId}&episode=${episode.episode_number}`); };
  const navigateEpisode = (direction) => {
    if (!animeDetails || !currentEpisode) return;
    const newEpisodeNumber = currentEpisode.episode_number + direction;
    const nextEpisode = animeDetails.episodes_list.find(e => e.episode_number === newEpisodeNumber);
    if (nextEpisode) { handleEpisodeSelect(nextEpisode); }
  };
  const handleToggleFavorite = async () => { if (!isLoggedIn) return; try { await toggleFavorites(animeId); } catch (error) { console.error('Error toggling favorite:', error); } };
  const isFavorite = favorites.includes(animeId);

  if (loading) return <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center"><LoadingSpinner size="lg" /></div>;
  
  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white">
      <style jsx global>{`.custom-scrollbar::-webkit-scrollbar { width: 6px; } .custom-scrollbar::-webkit-scrollbar-track { background: #2d2d2d; border-radius: 10px; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #555; border-radius: 10px; } .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #777; } .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; } .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }`}</style>
      <header className="bg-black/50 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-40">
        <div className="max-w-8xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-4">
          <button onClick={() => router.back()} className="text-gray-400 hover:text-white transition-colors"><ChevronLeft className="w-6 h-6" /></button>
          <div className="text-[#E50914] font-bold text-xl sm:text-2xl cursor-pointer" onClick={() => router.push('/')}>sakuraTV</div>
        </div>
      </header>
      <div className="max-w-8xl mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          <div className="xl:col-span-8">
            <div className="aspect-video bg-black rounded-xl overflow-hidden mb-6 border border-gray-700/30">
              {error ? <div className="w-full h-full flex items-center justify-center text-white bg-black"><AlertCircle className="w-8 h-8 mr-2 text-red-500" />{error}</div> : currentEpisode?.video_url ? <iframe src={currentEpisode.video_url} width="100%" height="100%" frameBorder="0" allowFullScreen allow="autoplay; encrypted-media" className="w-full h-full" key={`${currentEpisode.episode_number}-${currentServer}`} /> : <div className="w-full h-full flex items-center justify-center text-white bg-black"><AlertCircle className="w-8 h-8 mr-2 text-yellow-500" />Video URL not available for this episode.</div>}
            </div>
            <div className="bg-[#18181B] rounded-xl border border-gray-700/30 p-4 mb-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex-1"><h2 className="text-xl font-bold text-white mb-2">{currentEpisode ? `Episode ${currentEpisode.episode_number}: ${currentEpisode.title}` : 'Loading...'}</h2><div className="flex items-center gap-4 text-sm text-gray-400"><span>{animeDetails?.type || 'Unknown'}</span><span>•</span><span>{animeDetails?.aired_from_year || 'Unknown Year'}</span>{animeDetails?.score && <><span>•</span><div className="flex items-center gap-1"><Star className="w-4 h-4 text-yellow-500" /><span className="text-yellow-500">{animeDetails.score}</span></div></>}</div></div>
                <div className="flex items-center gap-3">{isLoggedIn && <button onClick={handleToggleFavorite} className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${isFavorite ? 'bg-[#E50914]/20 text-[#E50914] border border-[#E50914]/30' : 'bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-600'}`}><Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />{isFavorite ? 'Favorited' : 'Add to Favorites'}</button>}<VideoServerSelector servers={videoServers} currentServer={currentServer} onServerChange={(server) => setCurrentServer(server.id)} /></div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 mb-6"><button onClick={() => navigateEpisode(-1)} disabled={!currentEpisode || currentEpisode.episode_number === 1} className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors border border-gray-600"><ChevronLeft className="w-4 h-4" />Previous Episode</button><button onClick={() => navigateEpisode(1)} disabled={!animeDetails || !currentEpisode || currentEpisode.episode_number === animeDetails.episodes_list.length} className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors border border-gray-600">Next Episode<ChevronRight className="w-4 h-4" /></button></div>
            <div className="bg-[#18181B] rounded-xl border border-gray-700/30 p-6 mb-6"><h1 className="text-2xl font-bold mb-3">{animeDetails?.title_english || animeDetails?.title}</h1><p className="text-gray-400 text-sm line-clamp-3 mb-4">{animeDetails?.background}</p>{Array.isArray(animeDetails?.genre) && animeDetails.genre.length > 0 && <div className="flex flex-wrap gap-2 mb-4">{animeDetails.genre.map((genre, idx) => <span key={idx} className="px-3 py-1 bg-gray-700/50 text-gray-300 text-sm rounded-full border border-gray-600">{genre}</span>)}</div>}<div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm"><div><span className="text-gray-400">Status:</span><p className="text-white">{animeDetails?.status || 'Unknown'}</p></div><div><span className="text-gray-400">Episodes:</span><p className="text-white">{animeDetails?.episodes || 'Unknown'}</p></div><div><span className="text-gray-400">Studio:</span><p className="text-white">{animeDetails?.studio || 'Unknown'}</p></div><div><span className="text-gray-400">Duration:</span><p className="text-white">{animeDetails?.duration || 'Unknown'}</p></div></div></div>
            <div className="bg-[#18181B] rounded-xl border border-gray-700/30 mb-6"><div className="p-6 border-b border-gray-700/50"><h3 className="flex items-center gap-2 text-white font-semibold text-lg"><Users className="w-5 h-5" />Characters & Voice Artists</h3></div><div className="p-6">{characters.length > 0 ? <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{characters.map(character => <CharacterCard key={character.id} character={character} />)}</div> : <div className="text-center py-8 text-gray-400"><Users className="w-12 h-12 mx-auto mb-3 opacity-50" /><p>Character information not available</p></div>}</div></div>
            <CommentSection animeId={animeId} episodeNumber={currentEpisode?.episode_number} />
          </div>
          <div className="xl:col-span-4"><div className="sticky top-24 space-y-6"><EpisodeList episodes={animeDetails?.episodes_list || []} currentEpisodeNumber={currentEpisode?.episode_number} onEpisodeSelect={handleEpisodeSelect} loading={loading} /><div className="bg-[#18181B] rounded-xl border border-gray-700/30"><div className="p-4 border-b border-gray-700/50"><h3 className="text-white font-semibold text-lg">Related Anime</h3></div><div className="p-4"><div className="space-y-3">{[1, 2, 3].map((item) => <div key={item} className="flex gap-3 p-3 rounded-lg hover:bg-gray-800/50 transition-colors cursor-pointer border border-transparent hover:border-gray-600/50"><Image width={48} height={64} src={`https://placehold.co/80x112/E50914/ffffff?text=Anime${item}`} alt="Related anime" className="w-12 h-16 rounded object-cover flex-shrink-0" /><div className="flex-1 min-w-0"><h4 className="font-medium text-white text-sm mb-1 line-clamp-1">Related Anime Title {item}</h4><p className="text-xs text-gray-400 mb-1">TV • 2024</p><div className="flex items-center gap-1"><Star className="w-3 h-3 text-yellow-500" /><span className="text-yellow-500 text-xs">8.{item}</span></div></div></div>)}</div></div></div><div className="bg-[#18181B] rounded-xl border border-gray-700/30"><div className="p-4 border-b border-gray-700/50"><h3 className="text-white font-semibold text-lg">Statistics</h3></div><div className="p-4"><div className="space-y-4">{animeDetails?.score && <div className="flex justify-between items-center"><span className="text-gray-400">Score</span><div className="flex items-center gap-2"><Star className="w-4 h-4 text-yellow-500" /><span className="text-white font-semibold">{animeDetails.score}</span></div></div>}{animeDetails?.rank && <div className="flex justify-between items-center"><span className="text-gray-400">Rank</span><span className="text-white font-semibold">#{animeDetails.rank}</span></div>}{animeDetails?.popularity && <div className="flex justify-between items-center"><span className="text-gray-400">Popularity</span><span className="text-white font-semibold">#{animeDetails.popularity}</span></div>}{animeDetails?.members && <div className="flex justify-between items-center"><span className="text-gray-400">Members</span><span className="text-white font-semibold">{animeDetails.members.toLocaleString()}</span></div>}{animeDetails?.favorites && <div className="flex justify-between items-center"><span className="text-gray-400">Favorites</span><span className="text-white font-semibold">{animeDetails.favorites.toLocaleString()}</span></div>}<div className="flex justify-between items-center"><span className="text-gray-400">Views</span><span className="text-white font-semibold">{(animeDetails?.views || 0).toLocaleString()}</span></div></div></div></div></div></div>
        </div>
      </div>
    </div>
  );
};

const VideoPlayerPageWithSuspense = () => {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <VideoPlayerPage />
    </Suspense>
  );
};

export default VideoPlayerPageWithSuspense;
