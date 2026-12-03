import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';

vi.mock('@/lib/api', () => ({ apiJson: vi.fn() }));
import { apiJson } from '@/lib/api';
import { isSafeEmbedUrl } from '@/lib/embed';
import { VideoPlayerSection, PLAYER_LOAD_TIMEOUT_MS } from '@/components/watch/VideoPlayerSection';

const HOSTS = ['youtube.com', 'youtube-nocookie.com', 'vimeo.com'];
const YT = 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ';
const VIMEO = 'https://player.vimeo.com/video/76979871';
const anime = { title: 'Example', _id: '6b0eab3185185c50f74f9142', image_url: '', episodes_list: [{ episode_number: 1, title: 'One' }, { episode_number: 2, title: 'Two' }] };

const renderPlayer = (props = {}) => render(
  <VideoPlayerSection animeDetails={anime} selectedEpisode={1} onEpisodeSelect={() => {}} onToggleAutoPlay={() => {}} onToggleAutoNext={() => {}} onToggleLight={() => {}} {...props} />,
);
const one = 'https://filesforever.link/embed/one';
const two = 'https://rubystm.com/e/two.html';
const respond = sources => fetch.mockImplementation(async () => Response.json({ sources }));

beforeEach(() => {
  apiJson.mockReset();
  vi.stubGlobal('fetch', vi.fn());
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('isSafeEmbedUrl', () => {
  test('allows https players on listed hosts', () => {
    expect(isSafeEmbedUrl(YT, HOSTS)).toBe(true);
    expect(isSafeEmbedUrl(VIMEO, HOSTS)).toBe(true);
  });
  test.each([
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'http://www.youtube-nocookie.com/embed/x',
    'https://evil.example/embed',
    'https://youtube.com.evil.example/embed',
    'https://user:pw@www.youtube.com/embed/x',
    'https://www.youtube.com:8443/embed/x',
    42,
  ])('rejects %s', (url) => {
    expect(isSafeEmbedUrl(url, HOSTS)).toBe(false);
  });
});

describe('VideoPlayerSection', () => {
  test('shows a loading state, then the real servers', async () => {
    respond([{ id: 'anilut-0', server: 'Anilut 1', quality: 'HD', embedUrl: one }, { id: 'anilut-1', server: 'Anilut 2', embedUrl: two }]);
    renderPlayer();
    expect(screen.getByLabelText('Loading video servers')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Anilut 1 · HD' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Anilut 2' })).toBeTruthy();
    expect(fetch).toHaveBeenCalledWith('/stream-sources?title=Example&episode=1&season=0&kind=series', expect.anything());
    expect(apiJson).not.toHaveBeenCalled();
  });

  test('plays the selected server in a sandboxed iframe', async () => {
    respond([{ id: 'anilut-0', server: 'Anilut 1', embedUrl: one }, { id: 'anilut-1', server: 'Anilut 2', embedUrl: two }]);
    renderPlayer();
    fireEvent.click(await screen.findByLabelText('Play video'));
    let frame = screen.getByTitle('Video player: Anilut 1');
    expect(frame.getAttribute('src')).toBe(one);
    expect(frame.getAttribute('sandbox')).not.toMatch(/allow-top-navigation/);
    expect(frame.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin');

    fireEvent.click(screen.getByRole('button', { name: 'Anilut 2' }));
    frame = screen.getByTitle('Video player: Anilut 2');
    expect(frame.getAttribute('src')).toBe(two);
  });

  test('never falls back to the backend sample when Anilut has no match', async () => {
    apiJson.mockResolvedValue({ allowedHosts: HOSTS, sources: [{ id: 'sample-1', server: 'Sample (test)', embedUrl: YT }] });
    respond([]);
    renderPlayer();
    expect(await screen.findByText('Video Not Available')).toBeTruthy();
    expect(apiJson).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Play video')).toBeNull();
    expect(document.querySelector('iframe')).toBeNull();
  });

  test('never loads a source that fails the browser check', async () => {
    respond([{ id: 'anilut-0', server: 'Bad', embedUrl: 'javascript:alert(1)' }, { id: 'anilut-1', server: 'Other', embedUrl: 'https://evil.example/p' }]);
    renderPlayer();
    expect(await screen.findByText('Video Not Available')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Bad' })).toBeNull();
    expect(document.querySelector('iframe')).toBeNull();
  });

  test('shows an error with a working retry', async () => {
    fetch.mockResolvedValueOnce(new Response(null, { status: 502 }));
    renderPlayer();
    expect(await screen.findByText('Anilut is unavailable. Please retry.')).toBeTruthy();
    respond([{ id: 'anilut-0', server: 'Anilut 1', embedUrl: one }]);
    fireEvent.click(screen.getByRole('button', { name: /Try again/ }));
    expect(await screen.findByRole('button', { name: 'Anilut 1' })).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('falls back to the next server when one does not load', async () => {
    respond([{ id: 'anilut-0', server: 'First', embedUrl: one }, { id: 'anilut-1', server: 'Second', embedUrl: two }]);
    renderPlayer();
    const play = await screen.findByLabelText('Play video');
    vi.useFakeTimers(); // before Play: that's when the load timer starts
    fireEvent.click(play);
    expect(screen.getByTitle('Video player: First')).toBeTruthy();

    act(() => { vi.advanceTimersByTime(PLAYER_LOAD_TIMEOUT_MS + 10); });
    expect(screen.getByTitle('Video player: Second')).toBeTruthy();

    act(() => { vi.advanceTimersByTime(PLAYER_LOAD_TIMEOUT_MS + 10); });
    expect(screen.getByText('No server could load this episode')).toBeTruthy();
  });

  test('a player that loads is not replaced', async () => {
    respond([{ id: 'anilut-0', server: 'First', embedUrl: one }, { id: 'anilut-1', server: 'Second', embedUrl: two }]);
    renderPlayer();
    const play = await screen.findByLabelText('Play video');
    vi.useFakeTimers();
    fireEvent.click(play);
    fireEvent.load(screen.getByTitle('Video player: First'));
    act(() => { vi.advanceTimersByTime(PLAYER_LOAD_TIMEOUT_MS * 2); });
    expect(screen.getByTitle('Video player: First')).toBeTruthy();
  });

  test('changing episode loads that episode’s servers', async () => {
    respond([{ id: 'anilut-0', server: 'Anilut 1', embedUrl: one }]);
    const { rerender } = renderPlayer();
    await screen.findByRole('button', { name: 'Anilut 1' });
    rerender(<VideoPlayerSection animeDetails={anime} selectedEpisode={2} onEpisodeSelect={() => {}} onToggleAutoPlay={() => {}} onToggleAutoNext={() => {}} onToggleLight={() => {}} />);
    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(expect.stringContaining('episode=2&'), expect.anything()));
  });
});

test('ignores late Anilut links after an episode change when the backend is offline', async () => {
  const details = { ...anime, title: 'Example' };
  apiJson.mockRejectedValue(new Error('offline'));
  const response = n => Response.json({ sources: [{ id: 'anilut-0', server: 'Anilut 1', embedUrl: 'https://filesforever.link/embed/' + n }] });
  let finish;
  vi.stubGlobal('fetch', vi.fn().mockReturnValueOnce(new Promise(resolve => { finish = resolve; })).mockResolvedValueOnce(response(2)));
  try {
    const { rerender } = renderPlayer({ animeDetails: details });
    rerender(<VideoPlayerSection animeDetails={details} selectedEpisode={2} />);
    fireEvent.click(await screen.findByLabelText('Play video'));
    await act(async () => finish(response(1)));
    const frame = screen.getByTitle('Video player: Anilut 1');
    expect(frame.getAttribute('src')).toBe('https://filesforever.link/embed/2');
    expect(frame.getAttribute('sandbox')).not.toContain('allow-popups');
  } finally { vi.unstubAllGlobals(); }
});
