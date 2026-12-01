'use client';
// Moved verbatim from app/community/page.js.
import { useEffect, useRef } from 'react';

const AnimeTooltip = ({ activeAnime, isMobileView, onClose }) => {
    const tooltipRef = useRef(null);

    useEffect(() => {
        if (!isMobileView || !activeAnime) return;
        const listener = (event) => {
            if (tooltipRef.current && !tooltipRef.current.contains(event.target)) onClose();
        };
        const timerId = setTimeout(() => {
            document.addEventListener('mousedown', listener);
            document.addEventListener('touchstart', listener);
        }, 0);
        return () => {
            clearTimeout(timerId);
            document.removeEventListener('mousedown', listener);
            document.removeEventListener('touchstart', listener);
        };
    }, [isMobileView, onClose, activeAnime]);

    if (!activeAnime) return null;

    const { anime, rect } = activeAnime;
    const style = {};
    let animationName = '', arrowClasses = '';

    if (isMobileView) {
        animationName = 'slideInUp';
    } else {
        const tooltipWidth = 340;
        const viewportPadding = 20;
        const showOnRight = window.innerWidth - rect.right - viewportPadding > tooltipWidth;
        style.top = `${rect.top + rect.height / 2}px`;
        style.width = `${tooltipWidth}px`;
        style.transform = 'translateY(-50%)';
        if (showOnRight) {
            style.left = `${rect.right + 12}px`;
            animationName = 'fadeInRight';
            arrowClasses = 'absolute left-[-5px] top-1/2 -translate-y-1/2 rotate-45 border-b border-l';
        } else {
            style.left = `${rect.left - tooltipWidth - 12}px`;
            animationName = 'fadeInLeft';
            arrowClasses = 'absolute right-[-5px] top-1/2 -translate-y-1/2 rotate-45 border-t border-r';
        }
    }

    return (
        <>
            {isMobileView && <div className="fixed inset-0 bg-black/60 z-40" onClick={onClose} />}
            <div
                ref={tooltipRef}
                className={isMobileView ? 'fixed bottom-4 left-0 right-0 mx-auto w-[90vw] max-w-md z-50 bg-[#1f1f23] p-5 rounded-lg shadow-2xl border border-gray-700/50' : 'fixed z-50 bg-[#1f1f23] p-4 rounded-lg shadow-2xl border border-gray-700/50'}
                style={isMobileView ? { animation: `${animationName} 0.3s ease-out forwards` } : { ...style, animation: `${animationName} 0.2s ease-out forwards` }}
            >
                <h4 className="font-bold text-gray-100 leading-tight mb-2 text-base">{anime.title}</h4>
                <p className={`text-xs text-gray-300 mb-3 leading-relaxed ${isMobileView ? 'max-h-24 overflow-y-auto pr-2' : ''}`} style={{ wordBreak: 'break-word' }}>
                    {anime.synopsis || 'No synopsis available.'}
                </p>
                <div className="text-xs space-y-1 border-t border-gray-700 pt-3 mt-3">
                    <p><span className="font-semibold text-gray-400">Source:</span> <span className="text-gray-200">{anime.source}</span></p>
                    <p><span className="font-semibold text-gray-400">Genres:</span> <span className="text-gray-200">{anime.genres}</span></p>
                </div>
                {!isMobileView && <div className={`w-3 h-3 bg-[#1f1f23] border-gray-700/50 transform ${arrowClasses}`}></div>}
            </div>
        </>
    );
};

export { AnimeTooltip };
