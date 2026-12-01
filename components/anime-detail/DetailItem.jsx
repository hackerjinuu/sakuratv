'use client';
// Moved verbatim from app/anime-detail/page.js.

const DetailItem = ({ label, value, icon }) => (
    <div className="group flex justify-between items-start py-3 px-4 rounded-lg hover:bg-gray-800/30 transition-colors duration-200">
        <div className="flex items-center gap-3">
            {icon && <div className="text-gray-500 group-hover:text-gray-400 transition-colors">{icon}</div>}
            <span className="text-gray-400 text-sm font-medium">{label}</span>
        </div>
        <span className="text-white font-semibold text-sm text-right max-w-[60%]">{value || 'N/A'}</span>
    </div>
);

export { DetailItem };
