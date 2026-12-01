'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2, MessageSquare, User, Film, Hash, Calendar, Shield, Loader2, AlertCircle, Search, Eye } from 'lucide-react';
import { useProfileStore } from '@/lib/profileStore';
import { apiJson } from '@/lib/api';
import { API_URL } from '@/lib/config';
import { Skeleton, SkeletonRows } from '@/components/Skeletons';

// API Service for comment management
class CommentService {
    static baseUrl = API_URL;

    // Admin routes need the admin-panel session (stv_admin cookie), which is
    // created by logging in at /admin (with its email code / 2FA step).
    static async request(endpoint, options = {}) {
        return apiJson(`${this.baseUrl}${endpoint}`, options);
    }

    static async getAllComments() {
        return this.request('/admin/comments/manage'); // admin route (was /comments/manage, which never existed)
    }

    static async deleteComment(commentId) {
        return this.request(`/admin/comments/${commentId}`, { method: 'DELETE' });
    }

    static async deleteReply(commentId, replyId) {
        return this.request(`/comments/${commentId}/replies/${replyId}`, { method: 'DELETE' });
    }
}


const ManageCommentsPage = () => {
    const router = useRouter();
    const { user, isLoggedIn } = useProfileStore();
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (!isLoggedIn || user?.role !== 'admin') {
            router.push('/'); // Redirect if not an admin
            return;
        }

        const fetchComments = async () => {
            try {
                setLoading(true);
                const data = await CommentService.getAllComments();
                setComments(data.comments || []);
            } catch (err) {
                setError(err.status === 401 || err.status === 403
                    ? 'ADMIN_LOGIN'
                    : (err.message || 'Failed to fetch comments.'));
            } finally {
                setLoading(false);
            }
        };

        fetchComments();
    }, [isLoggedIn, user, router]);

    const handleDeleteComment = async (commentId) => {
        if (window.confirm('Are you sure you want to delete this comment and all its replies?')) {
            try {
                await CommentService.deleteComment(commentId);
                setComments(comments.filter(c => c._id !== commentId));
            } catch (err) {
                alert('Failed to delete comment: ' + err.message);
            }
        }
    };

    const handleDeleteReply = async (commentId, replyId) => {
        if (window.confirm('Are you sure you want to delete this reply?')) {
            try {
                await CommentService.deleteReply(commentId, replyId);
                setComments(comments.map(c => {
                    if (c._id === commentId) {
                        return { ...c, replies: c.replies.filter(r => r._id !== replyId) };
                    }
                    return c;
                }));
            } catch (err) {
                alert('Failed to delete reply: ' + err.message);
            }
        }
    };
    
    // Lowercase the search term once, not three times per comment.
    const term = searchTerm.toLowerCase();
    const filteredComments = term
        ? comments.filter(comment =>
            (comment.content || '').toLowerCase().includes(term) ||
            (comment.userId?.username || '').toLowerCase().includes(term) ||
            (comment.animeId?.title || '').toLowerCase().includes(term))
        : comments;

    if (loading) {
        return (
            <div className="min-h-screen bg-[#0B0B0B] text-white p-4 sm:p-6 lg:p-8">
                <div className="max-w-6xl mx-auto">
                    <Skeleton className="h-9 w-72 mb-3" />
                    <Skeleton className="h-5 w-96 max-w-full mb-8" />
                    <Skeleton className="h-11 w-full mb-6 rounded-lg" />
                    <SkeletonRows count={6} />
                </div>
            </div>
        );
    }

    if (error === 'ADMIN_LOGIN') {
        return (
            <div className="min-h-screen bg-[#0B0B0B] flex flex-col items-center justify-center gap-4 text-white p-6 text-center">
                <Shield className="w-10 h-10 text-pink-400" />
                <p className="text-lg">Managing comments needs an admin-panel login (with its security code).</p>
                <a href="/admin" className="px-5 py-2 rounded-lg bg-pink-600 hover:bg-pink-500 font-semibold">Open admin panel</a>
                <p className="text-sm text-gray-400">After logging in there, come back and refresh this page.</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center text-red-400">
                <AlertCircle className="w-8 h-8 mr-2" /> {error}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#0B0B0B] text-white p-4 sm:p-8">
            <div className="max-w-7xl mx-auto">
                <header className="mb-8">
                    <h1 className="text-3xl sm:text-4xl font-bold text-white flex items-center gap-3">
                        <Shield className="w-8 h-8 text-[#E50914]" />
                        Comment Management
                    </h1>
                    <p className="text-gray-400 mt-2">Oversee and moderate all user comments and replies.</p>
                </header>

                <div className="mb-6">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search by content, user, or anime..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-[#18181B] border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E50914]"
                        />
                    </div>
                </div>

                <div className="bg-[#18181B] rounded-lg border border-gray-700/50 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px]">
                            <thead className="bg-gray-800/50">
                                <tr>
                                    <th className="p-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider"><MessageSquare className="inline-block w-4 h-4 mr-1" />Comment</th>
                                    <th className="p-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider"><User className="inline-block w-4 h-4 mr-1" />User</th>
                                    <th className="p-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider"><Film className="inline-block w-4 h-4 mr-1" />Anime & Episode</th>
                                    <th className="p-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider"><Calendar className="inline-block w-4 h-4 mr-1" />Date</th>
                                    <th className="p-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-700/50">
                                {filteredComments.map(comment => (
                                    <React.Fragment key={comment._id}>
                                        <tr className="hover:bg-gray-800/30 transition-colors">
                                            <td className="p-4 max-w-sm">
                                                <div className="flex items-start gap-2">
                                                    {comment.isSpoiler && <span className="flex-shrink-0 mt-1 text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded-full flex items-center gap-1"><Eye className="w-3 h-3" />Spoiler</span>}
                                                    <p className="text-gray-300 text-sm break-words">{comment.content}</p>
                                                </div>
                                            </td>
                                            <td className="p-4 text-sm text-gray-300">
                                                <Link href={`/public-profile?username=${comment.userId.username}`} className="hover:text-[#E50914] hover:underline transition-colors">
                                                    {comment.userId.username}
                                                </Link>
                                            </td>
                                            <td className="p-4 text-sm text-gray-400">
                                                <div>{comment.animeId.title}</div>
                                                <div className="text-xs text-gray-500">Ep. {comment.episodeNumber}</div>
                                            </td>
                                            <td className="p-4 text-sm text-gray-400">{new Date(comment.createdAt).toLocaleString()}</td>
                                            <td className="p-4">
                                                <button onClick={() => handleDeleteComment(comment._id)} className="p-2 text-red-500 hover:text-red-400 hover:bg-red-500/10 rounded-full transition-colors">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                        {comment.replies && comment.replies.map(reply => (
                                            <tr key={reply._id} className="bg-gray-800/20 hover:bg-gray-800/40 transition-colors">
                                                <td className="pl-12 pr-4 py-3 max-w-sm">
                                                    <div className="flex items-start gap-2">
                                                        {reply.isSpoiler && <span className="flex-shrink-0 mt-1 text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded-full flex items-center gap-1"><Eye className="w-3 h-3" />Spoiler</span>}
                                                        <p className="text-gray-400 text-sm break-words">{reply.content}</p>
                                                    </div>
                                                </td>
                                                <td className="p-3 text-sm text-gray-400">
                                                    <Link href={`/public-profile?username=${reply.userId.username}`} className="hover:text-[#E50914] hover:underline transition-colors">
                                                        {reply.userId.username}
                                                    </Link>
                                                </td>
                                                <td className="p-3 text-sm text-gray-500 italic">Reply</td>
                                                <td className="p-3 text-sm text-gray-500">{new Date(reply.createdAt).toLocaleString()}</td>
                                                <td className="p-3">
                                                    <button onClick={() => handleDeleteReply(comment._id, reply._id)} className="p-2 text-red-600 hover:text-red-500 hover:bg-red-500/10 rounded-full transition-colors">
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                     {filteredComments.length === 0 && (
                        <div className="text-center py-16 text-gray-500">
                            <MessageSquare className="mx-auto w-12 h-12 mb-4 opacity-50" />
                            <p>No comments found.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ManageCommentsPage;
