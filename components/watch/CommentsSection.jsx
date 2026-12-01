'use client';
// Moved verbatim from app/watch/page.js.
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useProfileStore } from '@/lib/profileStore';
import { ApiService } from './shared';
import { CommentInput } from './CommentInput';
import { CommentItem } from './CommentItem';
import { SkeletonComments } from '@/components/Skeletons';

const CommentsSection = React.memo(({ animeId, episodeNumber, onAuthRequired }) => {
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [sortBy, setSortBy] = useState('newest');
    const [showAllComments, setShowAllComments] = useState(false);
    const { isLoggedIn, user } = useProfileStore();

    const fetchComments = useCallback(async () => {
        if (!animeId || !episodeNumber) return;
        setLoading(true); setError(null);
        try {
            const data = await ApiService.getComments(animeId, episodeNumber);
            setComments(data.comments || []);
        } catch (err) { setError('Failed to load comments.'); console.error(err); } 
        finally { setLoading(false); }
    }, [animeId, episodeNumber]);

    useEffect(() => { fetchComments(); }, [fetchComments]);
    
    const handlePostComment = async (content, isSpoiler) => {
        try {
            const data = await ApiService.postComment(animeId, episodeNumber, content, isSpoiler);
            setComments(prev => [data.comment, ...prev]);
        } catch (err) { console.error("Failed to post comment:", err); }
    };
    
    const handleCommentUpdate = useCallback((updatedComment) => {
        setComments(prevComments => prevComments.map(c => c._id === updatedComment._id ? updatedComment : c));
    }, []);

    const sortedComments = useMemo(() => {
        return [...comments].sort((a, b) => {
            if (sortBy === 'popular') return (b.likes.length + (b.replies?.length || 0)) - (a.likes.length + (a.replies?.length || 0));
            return new Date(b.createdAt) - new Date(a.createdAt);
        });
    }, [comments, sortBy]);

    const visibleComments = useMemo(() => {
        if (showAllComments) {
            return sortedComments;
        }
        return sortedComments.slice(0, 5);
    }, [sortedComments, showAllComments]);

    return (
        <div className="mt-8 bg-[#18181B] border border-gray-800 rounded-lg p-4 md:p-6">
            <div className="flex flex-wrap items-center gap-4 mb-6">
                <h2 className="text-xl font-bold text-white">Comments ({comments.length})</h2>
                <div className="ml-auto flex items-center space-x-2"><select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-gray-800/80 border border-gray-600 rounded-md px-3 py-1.5 text-sm focus:ring-2 focus:ring-[#E50914] focus:outline-none"><option value="newest">Newest</option><option value="popular">Popular</option></select></div>
            </div>
            <div className="mb-8">{isLoggedIn ? <CommentInput onSubmit={handlePostComment} placeholder="Join the discussion..." userProfileImage={user?.profileImage} /> : <div className="text-center p-4 border border-dashed border-gray-700 rounded-lg"><p className="text-gray-400">You must be logged in to comment.</p><button onClick={onAuthRequired} className="mt-2 bg-[#E50914] hover:bg-red-700 text-white px-4 py-1.5 rounded-lg text-sm font-semibold">Login</button></div>}</div>
            {loading && <SkeletonComments count={3} />}
            {error && <p className="text-center text-red-400">{error}</p>}
            {!loading && !error && (
              <div className="space-y-6">
                {visibleComments.length > 0 
                    ? visibleComments.map((comment) => (<CommentItem key={comment._id} comment={comment} onCommentUpdate={handleCommentUpdate} currentUserId={user?._id} onAuthRequired={onAuthRequired} />)) 
                    : <p className="text-center text-gray-500 py-8">Be the first to comment!</p>}
              </div>
            )}
            {!loading && !error && sortedComments.length > 5 && !showAllComments && (
                <div className="text-center mt-6">
                    <button 
                        onClick={() => setShowAllComments(true)}
                        className="bg-gray-800/80 hover:bg-gray-700/80 text-white font-medium py-2 px-6 rounded-lg transition-colors"
                    >
                        See More Comments
                    </button>
                </div>
            )}
            {!loading && !error && sortedComments.length > 5 && showAllComments && (
                <div className="text-center mt-6">
                    <button 
                        onClick={() => setShowAllComments(false)}
                        className="bg-gray-800/80 hover:bg-gray-700/80 text-white font-medium py-2 px-6 rounded-lg transition-colors"
                    >
                        Show Less
                    </button>
                </div>
            )}
        </div>
    );
});
CommentsSection.displayName = 'CommentsSection';

export { CommentsSection };
