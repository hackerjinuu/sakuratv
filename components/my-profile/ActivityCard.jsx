'use client';
// Moved verbatim from app/my-profile/page.js.
import { MessageSquare } from 'lucide-react';

const ActivityCard = ({ activity }) => {
    const timeAgo = (date) => {
        const seconds = Math.floor((new Date() - new Date(date)) / 1000);
        let interval = seconds / 31536000;
        if (interval > 1) return Math.floor(interval) + " years ago";
        interval = seconds / 2592000;
        if (interval > 1) return Math.floor(interval) + " months ago";
        interval = seconds / 86400;
        if (interval > 1) return Math.floor(interval) + " days ago";
        interval = seconds / 3600;
        if (interval > 1) return Math.floor(interval) + " hours ago";
        interval = seconds / 60;
        if (interval > 1) return Math.floor(interval) + " minutes ago";
        return Math.floor(seconds) + " seconds ago";
    }
    
    return (
        <div className="bg-[#18181B] border border-gray-800 rounded-lg p-4 flex items-start gap-3">
            <MessageSquare className="w-5 h-5 text-gray-500 mt-1 flex-shrink-0" />
            <div className="flex-grow">
                <p className="text-sm text-gray-300">
                    You commented on <span className="font-semibold text-white">{activity.animeId ? activity.animeId.title : '[Deleted Anime]'}</span>
                </p>
                <p className="text-xs text-gray-500 italic mt-1">{`"${activity.content.substring(0, 50)}..."`}</p>
                <p className="text-xs text-gray-500 mt-2">{timeAgo(activity.createdAt)}</p>
            </div>
        </div>
    );
};

export { ActivityCard };
