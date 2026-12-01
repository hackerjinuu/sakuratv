import { describe, test, expect } from 'vitest';
import { useReducer } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { FilterSidebar } from '@/components/search/FilterSidebar';
import { filterReducer } from '@/components/search/shared';

const initial = { searchTerm: '', type: 'All', status: 'All', genres: [], anime_genre: 'All', score: 0, year: '' };
const genres = Array.from({ length: 25 }, (_, i) => ({ name: i === 0 ? 'Action' : `Genre${i}` }));

let current;
function Harness() {
  const [filters, dispatch] = useReducer(filterReducer, initial);
  current = filters;
  return (
    <FilterSidebar filters={filters} dispatchFilters={dispatch} genres={genres} animeGenres={['Action', 'Drama']}
      onSearch={() => {}} isLoading={false} isMobileOpen={false} setMobileOpen={() => {}} />
  );
}

// The sidebar renders the same controls twice (desktop panel + mobile drawer); use the first.
const yearInput = () => screen.getAllByPlaceholderText('e.g. 2024')[0];

describe('Search filter sidebar', () => {
  test('typing a year keeps the same input (it used to be re-created on every keystroke)', () => {
    render(<Harness />);
    const input = yearInput();
    input.focus();
    fireEvent.change(input, { target: { value: '2' } });
    fireEvent.change(yearInput(), { target: { value: '20' } });
    fireEvent.change(yearInput(), { target: { value: '2023' } });
    expect(yearInput()).toBe(input);           // same DOM element
    expect(document.activeElement).toBe(input); // still focused
    expect(current.year).toBe('2023');
  });

  test('type and status buttons set the filter', () => {
    render(<Harness />);
    fireEvent.click(screen.getAllByRole('button', { name: 'TV Short' })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Currently Airing' })[0]);
    expect(current.type).toBe('TV Short');
    expect(current.status).toBe('Currently Airing');
  });

  test('score slider stores a number', () => {
    render(<Harness />);
    const slider = screen.getAllByRole('slider')[0];
    fireEvent.change(slider, { target: { value: '7.5' } });
    expect(current.score).toBe(7.5);
    expect(screen.getAllByRole('slider')[0]).toBe(slider);
  });

  test('genre tags toggle on and off', () => {
    render(<Harness />);
    // ("Action" also appears in the Anime Genre buttons, so use a tag-only genre.)
    const tag = () => screen.getAllByRole('button', { name: 'Genre3' })[0];
    fireEvent.click(tag());
    expect(current.genres).toContain('Genre3');
    fireEvent.click(tag());
    expect(current.genres).not.toContain('Genre3');
  });

  test('"Show all" genres stays open after picking one', () => {
    render(<Harness />);
    const details = document.querySelector('details');
    details.open = true;
    fireEvent.click(screen.getAllByRole('button', { name: 'Genre22' })[0]);
    expect(document.querySelector('details')).toBe(details);
    expect(details.open).toBe(true);
  });

  test('Clear All Filters resets everything except the search text', () => {
    render(<Harness />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Movie' })[0]);
    fireEvent.change(yearInput(), { target: { value: '2020' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Clear All Filters' })[0]);
    expect(current).toEqual(initial);
  });
});
