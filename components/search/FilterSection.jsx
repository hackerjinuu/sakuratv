'use client';
// Moved verbatim from app/Search/page.js.
import { useState } from 'react';

const FilterSection = ({ title, children, collapsible = false }) => {
  const [isExpanded, setIsExpanded] = useState(!collapsible);
  return (
    <div className="py-4 border-b border-gray-700/50">
      <div className={`flex justify-between items-center mb-3 ${collapsible ? 'cursor-pointer' : ''}`} onClick={() => collapsible && setIsExpanded(!isExpanded)} aria-expanded={isExpanded}><h3 className="font-semibold text-white text-md">{title}</h3>{collapsible && <svg className={`w-4 h-4 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>}</div>
      {isExpanded && <div>{children}</div>}
    </div>
  );
};

export { FilterSection };
