'use client';
// Moved verbatim from app/watch/page.js.

const ToggleSwitch = ({ id, checked, onChange, label }) => (
    <label htmlFor={id} className="flex items-center gap-2 cursor-pointer select-none text-sm text-gray-300">
        <div className="relative">
            <input type="checkbox" id={id} className="sr-only" checked={checked} onChange={onChange} />
            <div className={`block w-10 h-5 rounded-full transition-colors ${checked ? 'bg-[#E50914]' : 'bg-gray-700'}`}></div>
            <div className={`dot absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full transition-transform ${checked ? 'translate-x-5' : ''}`}></div>
        </div>
        <span>{label}</span>
    </label>
);

export { ToggleSwitch };
