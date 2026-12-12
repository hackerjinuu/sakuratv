'use client';
// Moved verbatim from app/watch/page.js.
import { useState } from 'react';
import Image from 'next/image';
import { Send } from 'lucide-react';
import { ToggleSwitch } from './ToggleSwitch';

const CommentInput = ({ onSubmit, placeholder, userProfileImage }) => {
    const [content, setContent] = useState('');
    const [isSpoiler, setIsSpoiler] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (content.trim()) {
            onSubmit(content, isSpoiler);
            setContent('');
            setIsSpoiler(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex items-start gap-3">
            {userProfileImage && <div className="w-10 h-10 rounded-full relative flex-shrink-0 overflow-hidden"><Image src={userProfileImage} alt="Your profile" fill sizes="40px" className="object-cover" /></div>}
            <div className="flex-1">
                <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder={placeholder} className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#E50914] focus:outline-none transition-colors" rows="2" />
                <div className="flex items-center justify-between mt-2">
                    <ToggleSwitch id={`spoiler-toggle-${Math.random()}`} checked={isSpoiler} onChange={() => setIsSpoiler(!isSpoiler)} label="Spoiler?" />
                    <button type="submit" className="bg-[#E50914] hover:bg-red-700 text-white px-4 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-2 disabled:opacity-50" disabled={!content.trim()}><Send size={14} /> Post</button>
                </div>
            </div>
        </form>
    );
};

export { CommentInput };
