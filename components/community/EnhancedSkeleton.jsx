'use client';
// Moved verbatim from app/community/page.js.
import { Skeleton } from './Skeleton';

const EnhancedSkeleton = ({ className, variant = 'default' }) => {
    const variants = {
        card: 'rounded-xl border border-gray-700/30',
        text: 'rounded-md',
        circle: 'rounded-full',
        button: 'rounded-lg'
    };
    return <Skeleton className={`${variants[variant]} ${className}`} />;
};

export { EnhancedSkeleton };
