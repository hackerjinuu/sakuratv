import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import Home from '@/components/home/HomePage';
import Page from '@/app/page';
import Coming from '@/app/coming/page';
import Watch from '@/app/watch/page';
import { ApiService as home } from '@/components/home/shared';
import { ApiService as player } from '@/components/watch/shared';
import { useProfileStore } from '@/lib/profileStore';

const push = vi.fn();
const params = new URLSearchParams('id=anime1&ep=1');
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }), useSearchParams: () => params, usePathname: () => '/watch',
}));
vi.mock('@/components/Header', () => ({ default: () => null }));
vi.mock('@/components/home/LazyAnimeCard', () => ({ LazyAnimeCard: () => null }));
vi.mock('@/components/watch/Breadcrumbs', () => ({ Breadcrumbs: () => null }));
vi.mock('@/components/watch/CharactersSection', () => ({ CharactersSection: () => null }));
vi.mock('@/components/watch/CommentsSection', () => ({ CommentsSection: () => null }));
vi.mock('@/components/watch/Sidebar', () => ({ Sidebar: () => null }));
vi.mock('@/components/watch/RecommendedSection', () => ({ RecommendedSection: () => null }));
vi.mock('@/components/watch/VideoPlayerSection', () => ({
  VideoPlayerSection: ({ onWatchProgress }) =>
    <button onClick={() => onWatchProgress(45, 120, true)}>Playback event</button>,
}));

beforeEach(() => {
  localStorage.setItem('welcomePopupHidden', 'true');
  useProfileStore.getState().sessionEnded();
  push.mockClear();
  document.cookie = 'stv_csrf=fixture; path=/';
});
afterEach(() => {
  document.cookie = 'stv_csrf=; Max-Age=0; path=/';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('Top Rated uses the paginated backend route', async () => {
  const request = vi.spyOn(home, 'request').mockResolvedValue([]);
  await home.getList('topRated', 2);
  expect(request).toHaveBeenCalledWith('/anime/top-rated?page=2&limit=18');
});

test('the public homepage includes titles without a second dashboard request or personal lists', async () => {
  const getDashboard = vi.spyOn(home, 'getHomeDashboard');
  const fetch = vi.fn().mockResolvedValue(Response.json({
    trending: [{ _id: 'A', title: 'Cached title', image_url: '/example.jpg' }],
    latest: [], topRated: [], popular: [], watchlist: ['private'], favorites: ['private'],
  }));
  vi.stubGlobal('fetch', fetch);
  const initial = await Page();
  expect(JSON.stringify(initial.props)).not.toContain('private');
  expect(fetch.mock.calls[0][1].credentials).toBe('omit');
  render(initial);
  expect(screen.getByText('Cached title')).toBeTruthy();
  expect(getDashboard).not.toHaveBeenCalled();
});

test('an offline prerender recovers through the existing browser dashboard', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  vi.spyOn(home, 'getHomeDashboard').mockResolvedValue({
    trending: [{ _id: 'A', title: 'Recovered title', image_url: '/example.jpg' }],
  });
  render(await Page());
  expect(await screen.findByText('Recovered title')).toBeTruthy();
});

test('the watch player mounts while recommendations are still pending', async () => {
  vi.spyOn(player, 'getAnimeDetails').mockResolvedValue({ _id: 'anime1', episodes_list: [{ episode_number: 1 }] });
  vi.spyOn(player, 'getList').mockReturnValue(new Promise(() => {}));
  render(<Watch />);
  expect(await screen.findByText('Playback event')).toBeTruthy();
});

test('an open homepage observes sign in and sign out without reloading', async () => {
  vi.spyOn(home, 'getHomeDashboard').mockResolvedValue({
    trending: [{ _id: 'A', title: 'Example', image_url: '/example.jpg' }],
  });
  render(<Home />);
  expect(await screen.findByText('Add to Watchlist')).toBeTruthy();
  act(() => useProfileStore.setState({ isLoggedIn: true, watchlist: [{ _id: 'A' }] }));
  expect(screen.getByText('In Watchlist')).toBeTruthy();
  act(() => useProfileStore.getState().sessionEnded());
  fireEvent.click(screen.getByText('Add to Watchlist'));
  expect(screen.getByText(/log in to use the watchlist/i)).toBeTruthy();
});

test.each(['toggleWatchlist', 'toggleFavorites'])('%s rolls back only the failed title', async action => {
  useProfileStore.setState({ isLoggedIn: true });
  let fail;
  vi.stubGlobal('fetch', vi.fn((url, options) => {
    const { animeId } = JSON.parse(options.body);
    if (animeId === 'first') return new Promise(resolve => { fail = resolve; });
    return Promise.resolve(Response.json({ anime: { _id: animeId } }));
  }));
  const toggle = useProfileStore.getState()[action];
  const first = toggle('first');
  const duplicate = toggle('first');
  expect(first).toBe(duplicate);
  await toggle('other');
  fail(Response.json({ message: 'unavailable' }, { status: 500 }));
  await expect(first).rejects.toThrow('unavailable');
  const list = action === 'toggleWatchlist' ? 'watchlist' : 'favorites';
  expect(useProfileStore.getState()[list]).toEqual([{ _id: 'other' }]);
});

test('an in-flight profile read cannot repopulate lists after logout', async () => {
  useProfileStore.setState({ isLoggedIn: true });
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ profile: { _id: 'user' }, watchlist: [{ _id: 'A' }] })));
  const read = useProfileStore.getState().fetchUserData();
  useProfileStore.getState().sessionEnded();
  await read;
  expect(useProfileStore.getState().watchlist).toEqual([]);
  expect(useProfileStore.getState().user).toBeNull();
});

test('notification signup requires a successful save and never prints the email', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ success: false }, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ success: true }));
  vi.stubGlobal('fetch', fetch);
  render(<Coming />);
  const email = screen.getByLabelText('Email for notification');
  fireEvent.change(email, { target: { value: 'viewer@example.org' } });
  fireEvent.submit(email.form);
  await screen.findByRole('alert');
  expect(screen.queryByRole('status')).toBeNull();
  expect(email.value).toBe('viewer@example.org');
  fireEvent.submit(email.form);
  await screen.findByRole('status');
  expect(fetch).toHaveBeenCalledWith('/api/launch-notifications', expect.objectContaining({ method: 'POST' }));
  expect(email.value).toBe('');
  expect(JSON.stringify(log.mock.calls)).not.toContain('viewer@example.org');
});

test('a silent player records history without using tab time to save or advance', async () => {
  vi.useFakeTimers();
  const fetchUserData = useProfileStore.getState().fetchUserData;
  useProfileStore.setState({ isLoggedIn: true, fetchUserData: vi.fn() });
  try {
    vi.spyOn(player, 'getAnimeDetails').mockResolvedValue({
      _id: 'anime1', duration: '2 min', episodes_list: [{ episode_number: 1, video_url: '/clip' }, { episode_number: 2 }],
    });
    vi.spyOn(player, 'getList').mockResolvedValue([]);
    vi.spyOn(player, 'recordHistory').mockResolvedValue(null);
    vi.spyOn(player, 'getProgress').mockResolvedValue(null);
    vi.spyOn(player, 'saveProgress').mockResolvedValue(null);
    let view;
    await act(async () => { view = render(<Watch />); });
    expect(player.recordHistory).toHaveBeenCalledWith('anime1', 1);
    act(() => vi.advanceTimersByTime(180000));
    expect(player.saveProgress).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Playback event'));
    expect(player.saveProgress).toHaveBeenCalledWith('anime1', 1, 45, 120);
    view.unmount();
  } finally {
    useProfileStore.setState({ fetchUserData });
  }
});

test('a save during login keeps other titles from the incoming profile', async () => {
  useProfileStore.setState({ isLoggedIn: true });
  let finish;
  vi.stubGlobal('fetch', vi.fn(url => url.endsWith('/full-profile')
    ? new Promise(resolve => { finish = resolve; })
    : Promise.resolve(Response.json({ anime: { _id: 'new' } }))));
  const read = useProfileStore.getState().fetchUserData();
  await useProfileStore.getState().toggleWatchlist('new');
  finish(Response.json({ profile: { _id: 'user' }, watchlist: [{ _id: 'before' }] }));
  await read;
  expect(useProfileStore.getState().watchlist.map(a => a._id)).toEqual(['new', 'before']);
});
