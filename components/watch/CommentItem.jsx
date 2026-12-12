'use client';
// Moved verbatim from app/watch/page.js.
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ThumbsUp, MessageSquare } from 'lucide-react';
import { ApiService, timeAgo } from './shared';
import { CommentInput } from './CommentInput';

const CommentItem = ({ comment, onCommentUpdate, currentUserId, onAuthRequired }) => {
    const [showReply, setShowReply] = useState(false);
    const [isContentSpoiler, setIsContentSpoiler] = useState(comment.isSpoiler);

    const handleLike = async (type, commentId, replyId = null) => {
        if (!currentUserId) {
            if (onAuthRequired) onAuthRequired();
            return;
        }
        try {
            if (type === 'comment') {
                await ApiService.likeComment(commentId);
                const updatedLikes = comment.likes.includes(currentUserId) ? comment.likes.filter(id => id !== currentUserId) : [...comment.likes, currentUserId];
                onCommentUpdate({ ...comment, likes: updatedLikes });
            } else {
                await ApiService.likeReply(commentId, replyId);
                const reply = comment.replies.find(r => r._id === replyId);
                const updatedLikes = reply.likes.includes(currentUserId) ? reply.likes.filter(id => id !== currentUserId) : [...reply.likes, currentUserId];
                const updatedReplies = comment.replies.map(r => r._id === replyId ? { ...r, likes: updatedLikes } : r);
                onCommentUpdate({ ...comment, replies: updatedReplies });
            }
        } catch (error) { console.error('Failed to like:', error); }
    };
    
    const handleReplySubmit = async (content, isSpoiler) => {
        if (!currentUserId) {
            if (onAuthRequired) onAuthRequired();
            return;
        }
        try {
            const data = await ApiService.postReply(comment._id, content, isSpoiler);
            onCommentUpdate(data.comment);
            setShowReply(false);
        } catch (error) { console.error('Failed to post reply:', error); }
    };

    const userTag = comment.userId?.displayTag;

    return (
      <div className="flex items-start space-x-3">
          {comment.userId && comment.userId.username ? (
              <Link href={`/public-profile?username=${comment.userId.username}`}>
                  <div className="w-10 h-10 rounded-full relative flex-shrink-0 overflow-hidden bg-gray-700 cursor-pointer">
                      <Image src={comment.userId.profileImage || `https://placehold.co/100x100/18181B/FFFFFF?text=${comment.userId.username[0].toUpperCase()}`} alt="User profile" fill sizes="48px" className="object-cover" />
                  </div>
              </Link>
          ) : (
              <div className="w-10 h-10 rounded-full relative flex-shrink-0 overflow-hidden bg-gray-700">
                  <Image src={comment.userId?.profileImage || `https://placehold.co/100x100/18181B/FFFFFF?text=${comment.userId?.username?.[0]?.toUpperCase() || 'U'}`} alt="User profile" fill sizes="48px" className="object-cover" />
              </div>
          )}
          <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1 flex-wrap">
                  {comment.userId && comment.userId.username ? (
                      <Link href={`/public-profile?username=${comment.userId.username}`}>
                          <span className="font-semibold text-sm text-white hover:text-[#E50914] transition-colors cursor-pointer">{comment.userId.username}</span>
                      </Link>
                  ) : (
                      <span className="font-semibold text-sm text-white">{comment.userId?.username || 'Deleted User'}</span>
                  )}
                  {userTag && <span className={`text-xs font-bold px-2 py-0.5 rounded-full text-white ${userTag.color}`}>{userTag.text}</span>}
                  <span className="text-gray-400 text-xs">{timeAgo(comment.createdAt)}</span>
              </div>
              <p className={`text-sm text-gray-300 transition-colors duration-300 ${isContentSpoiler ? 'bg-gray-700 text-transparent hover:bg-transparent hover:text-gray-300 rounded px-1 cursor-pointer' : ''}`} onClick={() => isContentSpoiler && setIsContentSpoiler(false)}>{comment.content}</p>
              <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400"><button onClick={() => setShowReply(!showReply)} className="hover:text-white flex items-center gap-1"><MessageSquare size={14} /> Reply</button><button onClick={() => handleLike('comment', comment._id)} className={`hover:text-white flex items-center gap-1 ${comment.likes.includes(currentUserId) ? 'text-red-500' : ''}`}><ThumbsUp size={14} /> {comment.likes.length}</button></div>
              {showReply && <div className="mt-3"><CommentInput onSubmit={handleReplySubmit} placeholder={`Replying to ${comment.userId?.username}...`} userProfileImage={comment.userId?.profileImage} /></div>}
              {comment.replies?.length > 0 && (
                  <div className="mt-4 space-y-4 pl-4 border-l-2 border-gray-800">
                      {comment.replies.map(reply => {
                          const replyUserTag = reply.userId?.displayTag;
                          return (
                              <div key={reply._id} className="flex items-start space-x-3">
                                  {reply.userId && reply.userId.username ? (
                                      <Link href={`/public-profile?username=${reply.userId.username}`}>
                                          <div className="w-8 h-8 rounded-full relative flex-shrink-0 overflow-hidden bg-gray-700 cursor-pointer">
                                              <Image src={reply.userId.profileImage || `https://placehold.co/100x100/18181B/FFFFFF?text=${reply.userId.username[0].toUpperCase()}`} alt="User profile" fill sizes="48px" className="object-cover" />
                                          </div>
                                      </Link>
                                  ) : (
                                      <div className="w-8 h-8 rounded-full relative flex-shrink-0 overflow-hidden bg-gray-700">
                                          <Image src={reply.userId?.profileImage || `https://placehold.co/100x100/18181B/FFFFFF?text=${reply.userId?.username?.[0]?.toUpperCase() || 'U'}`} alt="User profile" fill sizes="48px" className="object-cover" />
                                      </div>
                                  )}
                                  <div className="flex-1">
                                      <div className="flex items-center space-x-2 mb-1 flex-wrap">
                                          {reply.userId && reply.userId.username ? (
                                              <Link href={`/public-profile?username=${reply.userId.username}`}>
                                                  <span className="font-semibold text-sm text-white hover:text-[#E50914] transition-colors cursor-pointer">{reply.userId.username}</span>
                                              </Link>
                                          ) : (
                                              <span className="font-semibold text-sm text-white">{reply.userId?.username || 'Deleted User'}</span>
                                          )}
                                          {replyUserTag && <span className={`text-xs font-bold px-2 py-0.5 rounded-full text-white ${replyUserTag.color}`}>{replyUserTag.text}</span>}
                                          <span className="text-gray-400 text-xs">{timeAgo(reply.createdAt)}</span>
                                      </div>
                                      <p className="text-sm text-gray-300">{reply.content}</p>
                                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400"><button onClick={() => handleLike('reply', comment._id, reply._id)} className={`hover:text-white flex items-center gap-1 ${reply.likes.includes(currentUserId) ? 'text-red-500' : ''}`}><ThumbsUp size={14} /> {reply.likes.length}</button></div>
                                  </div>
                              </div>
                          );
                      })}
                  </div>
              )}
          </div>
      </div>
    );
};

export { CommentItem };
