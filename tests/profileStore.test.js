import { describe, test, expect, vi, beforeEach } from 'vitest';
import { useProfileStore } from '@/lib/profileStore';
import { API_URL } from '@/lib/config';

const json = (body, ok = true, status = 200) =>
  Promise.resolve({ ok, status, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) });

beforeEach(() => {
  useProfileStore.setState({ isLoggedIn: true, token: 't', watchlist: [{ _id: 'kept' }], favorites: [] });
});

describe('API_URL', () => {
  test('defaults to the same-origin /api proxy', () => {
    expect(API_URL).toBe('/api');
  });
});

describe('watchlist toggle (optimistic)', () => {
  test('adds immediately, then swaps in the card the server returns', async () => {
    globalThis.fetch = vi.fn(() => json({ success: true, anime: { _id: 'new', title: 'Frieren' } }));
    const pending = useProfileStore.getState().toggleWatchlist('new');
    expect(useProfileStore.getState().watchlist.map(a => a._id)).toEqual(['new', 'kept']); // before the request finishes
    await pending;
    expect(useProfileStore.getState().watchlist[0]).toEqual({ _id: 'new', title: 'Frieren' });
    expect(fetch).toHaveBeenCalledWith(`${API_URL}/user/watchlist`, expect.objectContaining({ method: 'POST' }));
  });

  test('removes an anime that is already in the list', async () => {
    globalThis.fetch = vi.fn(() => json({ success: true }));
    await useProfileStore.getState().toggleWatchlist('kept');
    expect(useProfileStore.getState().watchlist).toEqual([]);
    expect(fetch).toHaveBeenCalledWith(`${API_URL}/user/watchlist/kept`, expect.objectContaining({ method: 'DELETE' }));
  });

  test('rolls back if the server refuses', async () => {
    globalThis.fetch = vi.fn(() => json({ message: 'nope' }, false, 500));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(useProfileStore.getState().toggleWatchlist('new')).rejects.toThrow('nope');
    expect(useProfileStore.getState().watchlist.map(a => a._id)).toEqual(['kept']);
  });

  test('does nothing when logged out', async () => {
    useProfileStore.setState({ isLoggedIn: false });
    globalThis.fetch = vi.fn();
    await useProfileStore.getState().toggleWatchlist('new');
    expect(fetch).not.toHaveBeenCalled();
  });
});
