'use client';
// Moved verbatim from app/community/page.js.

const SidebarWidget = ({ title, children, icon, className = "" }) => (
  <div className={`bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl shadow-xl mb-6 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300 ${className}`}>
    <h3 className="text-xl font-bold text-gray-100 border-b-2 border-gray-700/50 pb-4 mb-6 flex items-center gap-3">
      <div className="p-2 bg-[#E50914]/20 rounded-lg border border-[#E50914]/30">
        {icon}
      </div>
      {title}
    </h3>
    {children}
  </div>
);

export { SidebarWidget };
