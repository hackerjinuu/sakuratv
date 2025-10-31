'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2, MessageSquare, User, Film, Hash, Calendar, Shield, Loader2, AlertCircle, Search, Eye } from 'lucide-react';
import { useProfileStore, getAuthToken } from '@/lib/profileStore';

// API Service for comment management
class CommentService {
    static baseUrl = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com//api';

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

    static async getAllComments() {
        return this.request('/comments/manage');
    }

    static async deleteComment(commentId) {
        return this.request(`/comments/${commentId}`, { method: 'DELETE' });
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
                setError(err.message || 'Failed to fetch comments.');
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
    
    const filteredComments = comments.filter(comment => 
        comment.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        comment.userId.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        comment.animeId.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return (
            <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center">
                <Loader2 className="w-12 h-12 text-[#E50914] animate-spin" />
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
