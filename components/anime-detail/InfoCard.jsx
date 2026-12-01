'use client';
// Moved verbatim from app/anime-detail/page.js.

const InfoCard = ({ title, icon, children, className = "" }) => (
    <div className={`bg-gradient-to-br from-[#18181B] to-[#1a1a1d] rounded-2xl p-6 sm:p-8 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300 shadow-xl ${className}`}>
        <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-[#E50914]/20 rounded-lg border border-[#E50914]/30">
                {icon}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
                {title}
            </h2>
        </div>
        {children}
    </div>
);

export { InfoCard };
