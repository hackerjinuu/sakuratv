/**
 * Shared loading skeletons. Grey shapes that match the layout of the content
 * that's loading, so pages don't jump around or show spinners.
 */

/** Base block: pass size/shape classes, e.g. <Skeleton className="h-4 w-32" />. */
export const Skeleton = ({ className = '' }) => (
  <div aria-hidden="true" className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />
);

/** An anime poster card: poster, title, two meta lines. */
export const SkeletonCard = () => (
  <div className="rounded-xl overflow-hidden bg-[#18181B] border border-gray-700/30">
    <Skeleton className="w-full aspect-[2/3] rounded-none" />
    <div className="p-4">
      <Skeleton className="h-5 w-3/4 mb-3" />
      <Skeleton className="h-4 w-1/2 mb-2" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  </div>
);

/** A grid of poster cards. `className` should match the real grid's columns. */
export const SkeletonGrid = ({ count = 12, className = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6' }) => (
  <div className={className} role="status" aria-label="Loading">
    {Array.from({ length: count }, (_, i) => <SkeletonCard key={i} />)}
  </div>
);

/** A row of pill-shaped tags (genre / filter buttons). */
export const SkeletonTags = ({ count = 10 }) => {
  const widths = ['w-14', 'w-20', 'w-16', 'w-24', 'w-12', 'w-20', 'w-16', 'w-14', 'w-24', 'w-18'];
  return (
    <div className="flex flex-wrap gap-2" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} className={`h-8 rounded-lg ${widths[i % widths.length]}`} />)}
    </div>
  );
};

/** Rows for a search-results dropdown: small poster + two lines. */
export const SkeletonSearchRows = ({ count = 4 }) => (
  <div role="status" aria-label="Searching">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex items-center gap-3 p-3 border-b border-gray-700/50 last:border-b-0">
        <Skeleton className="w-12 h-16 flex-shrink-0 rounded" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
    ))}
  </div>
);

/** Comment threads: avatar, name line, text lines, action line. */
export const SkeletonComments = ({ count = 3 }) => (
  <div className="space-y-6" role="status" aria-label="Loading comments">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex gap-3">
        <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-24 mt-1" />
        </div>
      </div>
    ))}
  </div>
);

/** Character cards: portrait, name, role, voice actor. */
export const SkeletonCharacters = ({ count = 6 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" role="status" aria-label="Loading characters">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex gap-3 p-3 rounded-lg border border-gray-800/50 bg-gray-900/30">
        <Skeleton className="w-16 h-20 flex-shrink-0 rounded-lg" />
        <div className="flex-1 space-y-2 py-1">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/3 rounded-full" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
    ))}
  </div>
);

/** Simple list rows (admin tables, activity lists). */
export const SkeletonRows = ({ count = 6 }) => (
  <div className="space-y-3" role="status" aria-label="Loading">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="p-4 rounded-lg bg-[#18181B] border border-gray-800 space-y-2">
        <div className="flex justify-between gap-4">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-16" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    ))}
  </div>
);

/** Generic page: title, tab row, card grid. Used while a page's code loads. */
export const SkeletonPage = () => (
  <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8" role="status" aria-label="Loading page">
    <Skeleton className="h-10 w-64 mb-6" />
    <div className="flex gap-3 mb-8">
      {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-9 w-24 rounded-lg" />)}
    </div>
    <SkeletonGrid count={12} />
  </div>
);
