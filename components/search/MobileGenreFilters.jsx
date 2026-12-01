'use client';
// Moved verbatim from app/Search/page.js.
import { FilterSection } from './FilterSection';
import { GenreTag } from './GenreTag';
import { SkeletonTags } from '@/components/Skeletons';

const MobileGenreFilters = ({ genres, filters, dispatchFilters }) => {
    return (
        <div className="bg-[#18181B] rounded-xl border border-gray-700/50 p-4 mb-6">
            <FilterSection title="Genres">
                <div className="space-y-3">{genres.length === 0 && <SkeletonTags count={12} />}<div className="flex flex-wrap gap-2">{genres.slice(0, 20).map(({ name }) => <GenreTag key={name} genre={name} isSelected={filters.genres.includes(name)} onClick={() => dispatchFilters({ type: 'TOGGLE_GENRE', payload: name })} />)}</div>{genres.length > 20 && <details className="group"><summary className="cursor-pointer text-[#E50914] hover:text-red-400 text-sm">Show all genres ({genres.length - 20} more)</summary><div className="flex flex-wrap gap-2 mt-3">{genres.slice(20).map(({ name }) => <GenreTag key={name} genre={name} isSelected={filters.genres.includes(name)} onClick={() => dispatchFilters({ type: 'TOGGLE_GENRE', payload: name })} />)}</div></details>}</div>
            </FilterSection>
        </div>
    );
};

export { MobileGenreFilters };
