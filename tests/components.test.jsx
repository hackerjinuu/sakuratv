import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { EpisodeList } from '@/components/watch/EpisodeList';
import { Pagination } from '@/components/search/Pagination';
import { AnimeCard } from '@/components/search/AnimeCard';

const episodes = Array.from({ length: 12 }, (_, i) => ({ episode_number: i + 1, title: i === 4 ? 'The Hero Returns' : `Episode ${i + 1}` }));

describe('EpisodeList (watch page)', () => {
  test('lists every episode and highlights the selected one', () => {
    render(<EpisodeList episodes={episodes} selectedEpisode={3} onEpisodeSelect={() => {}} />);
    expect(screen.getAllByRole('button')).toHaveLength(12);
    expect(screen.getByRole('button', { name: /Ep 3:/ }).className).toMatch(/E50914/);
  });

  test('filters by episode number or title', () => {
    render(<EpisodeList episodes={episodes} selectedEpisode={1} onEpisodeSelect={() => {}} />);
    const search = screen.getByLabelText('Search episodes');
    fireEvent.change(search, { target: { value: 'hero' } });
    expect(screen.getAllByRole('button')).toHaveLength(1);
    fireEvent.change(search, { target: { value: '1' } });
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual(
      expect.arrayContaining([expect.stringMatching(/Ep 1:/), expect.stringMatching(/Ep 10:/)]));
    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(screen.getByText('No episodes found.')).toBeTruthy();
  });

  test('reports the clicked episode', () => {
    const onSelect = vi.fn();
    render(<EpisodeList episodes={episodes} selectedEpisode={1} onEpisodeSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: /Ep 7:/ }));
    expect(onSelect).toHaveBeenCalledWith(7);
  });
});

describe('Pagination (search page)', () => {
  test('hidden when there is only one page', () => {
    const { container } = render(<Pagination currentPage={1} totalPages={1} totalResults={5} onPageChange={() => {}} />);
    expect(container.innerHTML).toBe('');
  });

  test('shows a window of pages with ellipses', () => {
    render(<Pagination currentPage={10} totalPages={50} totalResults={1000} onPageChange={() => {}} />);
    const labels = screen.getAllByRole('button').map(b => b.textContent);
    expect(labels).toEqual(['Previous', '1', '...', '8', '9', '10', '11', '12', '...', '50', 'Next']);
  });

  test('Previous is disabled on the first page; Next moves forward', () => {
    const onPage = vi.fn();
    render(<Pagination currentPage={1} totalPages={5} totalResults={100} onPageChange={onPage} />);
    expect(screen.getByRole('button', { name: 'Previous' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPage).toHaveBeenCalledWith(2);
  });
});

describe('Search AnimeCard hover popup (regression)', () => {
  // This popup used to crash with "toggleFavorites is not defined".
  test('opens on hover and its buttons call the handlers it was given', async () => {
    vi.useFakeTimers();
    window.innerWidth = 1280; // the popup is desktop-only
    const onFav = vi.fn();
    const onWatch = vi.fn();
    const anime = { _id: 'a1', title: 'Naruto', image_url: 'x.jpg', type: 'TV', episodes: 220, score: 8, aired_from_year: 2002, genres: 'Action, Adventure', status: 'Finished Airing', background: 'A ninja story.' };
    const { container } = render(
      <AnimeCard anime={anime} onAnimeClick={() => {}} isFavorited={false} isWatchlisted={false}
        onToggleFavorite={onFav} onToggleWatchlist={onWatch} />);

    fireEvent.mouseEnter(container.querySelector('.group')); // the card itself
    await act(async () => { vi.runAllTimers(); });
    vi.useRealTimers();

    const fav = await screen.findByTitle('Add to Favorites');
    fireEvent.click(fav);
    fireEvent.click(screen.getByTitle('Add to Watchlist'));
    expect(onFav).toHaveBeenCalledWith('a1');
    expect(onWatch).toHaveBeenCalledWith('a1');
  });
});
