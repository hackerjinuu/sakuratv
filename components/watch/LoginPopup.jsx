'use client';
// Moved verbatim from app/watch/page.js.
import { useEffect, useRef } from 'react';
import { useClickOutside } from './shared';

const LoginPopup = ({ onClose, onLogin }) => {
    const popupRef = useRef(null);
    useClickOutside(popupRef, onClose);

    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, []);

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in">
            <div ref={popupRef} className="w-full max-w-sm bg-gradient-to-br from-[#1c1c1f] to-[#121212] border-2 border-[#E50914]/50 rounded-2xl shadow-2xl p-8 text-center animate-slide-up-fade">
                <h3 className="font-bold text-2xl text-white mb-4">Login Required</h3>
                <p className="text-gray-300 mb-6">You need to be logged in to perform this action.</p>
                <div className="flex flex-col gap-4">
                    <button onClick={onLogin} className="w-full bg-[#E50914] hover:bg-red-700 text-white px-4 py-3 rounded-lg font-semibold transition-transform duration-200 transform hover:scale-105">
                        Go to Login
                    </button>
                    <button onClick={onClose} className="w-full bg-gray-800/80 hover:bg-gray-700/80 text-white px-4 py-3 rounded-lg font-semibold transition-colors">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
};

export { LoginPopup };
