'use client';
// Moved verbatim from app/my-profile/page.js.
import { useState, useEffect } from 'react';
import Image from 'next/image';

// --- REUSABLE COMPONENTS ---
const CustomImage = ({ src, alt, width, height, className, ...props }) => {
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false); // Retry if the src prop changes
    }, [src]);

    // If the image can't load, show a plain grey circle instead of trying another
    // remote image (which used to fail too and leave the alt text showing).
    if (!src || failed) {
        return (
            <div
                role="img"
                aria-label={alt}
                className={`${className || ''} bg-gray-700 flex items-center justify-center text-gray-400 text-xl font-semibold`}
            >
                ?
            </div>
        );
    }

    return (
        <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            className={className}
            {...props}
            style={{ objectFit: 'cover' }}
            onError={() => setFailed(true)}
        />
    );
};

export { CustomImage };
