'use client';
// Helpers used by app/community/page.js and its components (moved from the page file).

const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

export { formatDate };
