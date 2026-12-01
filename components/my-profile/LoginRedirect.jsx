'use client';
// Moved verbatim from app/my-profile/page.js.
import Link from 'next/link';
import { LogIn } from 'lucide-react';

const LoginRedirect = () => {
    return (
        <div className="bg-[#0B0B0B] min-h-screen text-gray-300 font-sans">
            <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                 <div className="bg-[#18181B] border border-gray-800 rounded-2xl max-w-sm w-full mx-auto p-8 text-center shadow-2xl shadow-red-900/20 transform transition-all opacity-0 animate-fade-in-up">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E50914]/20 border-2 border-[#E50914]/50 mb-6">
                        <LogIn className="h-8 w-8 text-[#E50914]" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-3">Access Restricted</h2>
                    <p className="text-gray-400 mb-8">You must be logged in to view this page. Please sign in to continue.</p>
                    <Link 
                        href="/" 
                        className="inline-block w-full px-6 py-3 bg-[#E50914] text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-transform transform hover:scale-105"
                    >
                        Return to Home
                    </Link>
                </div>
            </div>
            {/* Add keyframes for the animation */}
            <style jsx>{`
                @keyframes fadeIn-up {
                    from {
                        opacity: 0;
                        transform: translateY(20px) scale(0.98);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }
                .animate-fade-in-up {
                    animation: fadeIn-up 0.4s ease-out forwards;
                }
            `}</style>
        </div>
    );
};

export { LoginRedirect };
