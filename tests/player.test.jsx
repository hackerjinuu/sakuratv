import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';

vi.mock('@/lib/api', () => ({ apiJson: vi.fn() }));
import { apiJson } from '@/lib/api';
import {
  isSafeEmbedUrl,
  isZokoanimeEmbedUrl,
  buildZokoanimeEmbedUrl,
  ZOKOANIME_ORIGIN,
} from '@/lib/embed';
import { VideoPlayerSection, PLAYER_LOAD_TIMEOUT_MS } from '@/components/watch/VideoPlayerSection';

const HOSTS = ['youtube.com', 'youtube-nocookie.com', 'vimeo.com', 'zokoanime.video', 'ravok.buzz'];
const YT = 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ';
const VIMEO = 'https://player.vimeo.com/video/76979871';
const ZOKO_SUB = 'https://zokoanime.video/stream/mal/21/1/sub?color=e50914';
const ZOKO_DUB = 'https://zokoanime.video/stream/mal/21/1/dub?color=e50914';
const RAVOK = 'https://ravok.buzz/video/hindi1';
const anime = { title: 'Example', _id: '6b0eab3185185c50f74f9142', anime_id: 21, image_url: '', episodes_list: [{ episode_number: 1, title: 'One' }, { episode_number: 2, title: 'Two' }] };

const renderPlayer = (props = {}) => render(
  <VideoPlayerSection animeDetails={anime} selectedEpisode={1} onEpisodeSelect={() => {}} onToggleAutoPlay={() => {}} onToggleAutoNext={() => {}} onToggleLight={() => {}} {...props} />,
);
const one = 'https://filesforever.link/embed/one';
const two = 'https://rubystm.com/e/two.html';
const respond = sources => fetch.mockImplementation(async () => Response.json({ sources }));
const respondBackend = (sources, allowedHosts = HOSTS) => apiJson.mockResolvedValue({ allowedHosts, sources });

beforeEach(() => {
  apiJson.mockReset();
  apiJson.mockResolvedValue({ allowedHosts: HOSTS, sources: [] });
  vi.stubGlobal('fetch', vi.fn());
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('isSafeEmbedUrl', () => {
  test('allows https players on listed hosts', () => {
    expect(isSafeEmbedUrl(YT, HOSTS)).toBe(true);
    expect(isSafeEmbedUrl(VIMEO, HOSTS)).toBe(true);
    expect(isSafeEmbedUrl(ZOKO_SUB, HOSTS)).toBe(true);
    expect(isSafeEmbedUrl(RAVOK, HOSTS)).toBe(true);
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

  test('validates and builds Zokoanime embed URLs', () => {
    expect(isZokoanimeEmbedUrl(ZOKO_SUB)).toBe(true);
    expect(isZokoanimeEmbedUrl('https://zokoanime.video/docs')).toBe(false);
    expect(buildZokoanimeEmbedUrl('https://zokoanime.video/stream/anilist/16498/3/sub', {
      color: '#35d5bf',
      autoplay: true,
      autoNext: true,
      autoSkip: false,
      time: 95.8,
    })).toBe('https://zokoanime.video/stream/ani/16498/3/sub?color=35d5bf&autoplay=1&time=95&asi=0&autonext=1');
  });
});

describe('VideoPlayerSection', () => {
  test('shows ravok.buzz as the main Hindi server in a dropdown, with Dub/Sub/Hindi buttons below', async () => {
    respondBackend([
      { id: 'zokoanime-1', server: 'Zokoanime (Sub)', provider: 'zokoanime', track: 'sub', embedUrl: ZOKO_SUB },
      { id: 'zokoanime-2', server: 'Zokoanime (Dub)', provider: 'zokoanime', track: 'dub', embedUrl: ZOKO_DUB },
    ]);
    respond([
      { id: 'anilut-0', server: 'Anilut 1', quality: 'HD', embedUrl: one },
      { id: 'anilut-1', server: 'Anilut 2', embedUrl: RAVOK },
    ]);
    renderPlayer();
    expect(screen.getByLabelText('Loading video servers')).toBeTruthy();

    const select = await screen.findByLabelText('Video server');
    const optionTexts = Array.from(select.querySelectorAll('option')).map(o => o.textContent);
    expect(optionTexts).toEqual(['Anilut Main', 'Anilut 1 · HD']);
    expect(select.value).toBe('anilut-1');

    // Track options appear under the server section
    const hindiBtn = screen.getByRole('button', { name: 'Hindi' });
    const subBtn = screen.getByRole('button', { name: 'Sub' });
    const dubBtn = screen.getByRole('button', { name: 'Dub' });
    expect(hindiBtn.getAttribute('aria-pressed')).toBe('true');
    expect(subBtn.getAttribute('aria-pressed')).toBe('false');
    expect(dubBtn.getAttribute('aria-pressed')).toBe('false');

    expect(apiJson).toHaveBeenCalledWith(`/anime/${anime._id}/episode/1/sources`, expect.anything());
    expect(fetch).toHaveBeenCalledWith('/stream-sources?title=Example&episode=1&season=0&kind=series', expect.anything());
  });

  test('switches servers via dropdown and switches audio tracks between Hindi, Sub, and Dub', async () => {
    respondBackend([
      { id: 'zokoanime-1', server: 'Zokoanime (Sub)', provider: 'zokoanime', track: 'sub', embedUrl: ZOKO_SUB },
      { id: 'zokoanime-2', server: 'Zokoanime (Dub)', provider: 'zokoanime', track: 'dub', embedUrl: ZOKO_DUB },
    ]);
    respond([
      { id: 'anilut-0', server: 'Anilut 1', embedUrl: RAVOK },
      { id: 'anilut-1', server: 'Anilut 2', embedUrl: one },
    ]);
    renderPlayer({ autoNext: true, initialTime: 42 });
    fireEvent.click(await screen.findByLabelText('Play video'));

    // Main Hindi server (ravok.buzz) plays first inside sandbox
    let frame = screen.getByTitle('Video player: Anilut Main');
    expect(frame.getAttribute('src')).toBe(RAVOK);
    expect(frame.getAttribute('sandbox')).not.toMatch(/allow-top-navigation/);
    expect(frame.getAttribute('sandbox')).not.toContain('allow-popups');
    expect(frame.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin');
    expect(screen.queryByLabelText('sakuraTV player watermark')).toBeNull();

    // Change secondary server via dropdown
    fireEvent.change(screen.getByLabelText('Video server'), { target: { value: 'anilut-1' } });
    frame = screen.getByTitle('Video player: Anilut 2');
    expect(frame.getAttribute('src')).toBe(one);

    // Switch to Sub track -> Zokoanime (Sub) without sandbox, with sakuraTV watermark
    fireEvent.click(screen.getByRole('button', { name: 'Sub' }));
    frame = screen.getByTitle('Video player: Zokoanime (Sub)');
    expect(frame.hasAttribute('sandbox')).toBe(false);
    expect(frame.getAttribute('allow')).toContain('autoplay');
    expect(frame.getAttribute('src')).toBe('https://zokoanime.video/stream/mal/21/1/sub?color=e50914&autoplay=1&time=42&asi=0&autonext=1');
    const watermark = screen.getByLabelText('sakuraTV player watermark');
    expect(watermark.textContent).toBe('sakuraTV');
    expect(watermark.className).toContain('bg-black');
    expect(watermark.className).not.toContain('bg-black/');

    // Switch to Dub track -> Zokoanime (Dub)
    fireEvent.click(screen.getByRole('button', { name: 'Dub' }));
    frame = screen.getByTitle('Video player: Zokoanime (Dub)');
    expect(frame.getAttribute('src')).toBe('https://zokoanime.video/stream/mal/21/1/dub?color=e50914&autoplay=1&time=42&asi=0&autonext=1');
  });

  test('never loads a source that fails the browser check or a sample source', async () => {
    respondBackend([
      { id: 'bad-backend', server: 'BadBackend', embedUrl: 'https://evil.example/b' },
      { id: 'sample-1', server: 'Sample (test)', provider: 'sample', embedUrl: YT },
    ]);
    respond([{ id: 'anilut-0', server: 'Bad', embedUrl: 'javascript:alert(1)' }, { id: 'anilut-1', server: 'Other', embedUrl: 'https://evil.example/p' }]);
    renderPlayer();
    expect(await screen.findByText('Video Not Available')).toBeTruthy();
    expect(screen.queryByLabelText('Video server')).toBeNull();
    expect(document.querySelector('iframe')).toBeNull();
  });

  test('still works when backend fails if Anilut succeeds', async () => {
    apiJson.mockRejectedValueOnce(new Error('backend down'));
    respond([{ id: 'anilut-0', server: 'Anilut 1', embedUrl: RAVOK }]);
    renderPlayer();
    const select = await screen.findByLabelText('Video server');
    expect(Array.from(select.querySelectorAll('option')).map(o => o.textContent)).toEqual(['Anilut Main']);
  });

  test('shows an error with a working retry when all providers fail', async () => {
    apiJson.mockRejectedValueOnce(new Error('backend down'));
    fetch.mockResolvedValueOnce(new Response(null, { status: 502 }));
    renderPlayer();
    expect(await screen.findByText('Video servers are unavailable. Please retry.')).toBeTruthy();
    respondBackend([]);
    respond([{ id: 'anilut-0', server: 'Anilut 1', embedUrl: RAVOK }]);
    fireEvent.click(screen.getByRole('button', { name: /Try again/ }));
    expect(await screen.findByLabelText('Video server')).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('falls back to the next server when one does not load', async () => {
    respond([{ id: 'anilut-0', server: 'First', embedUrl: RAVOK }, { id: 'anilut-1', server: 'Second', embedUrl: two }]);
    renderPlayer();
    const play = await screen.findByLabelText('Play video');
    vi.useFakeTimers(); // before Play: that's when the load timer starts
    fireEvent.click(play);
    expect(screen.getByTitle('Video player: Anilut Main')).toBeTruthy();

    act(() => { vi.advanceTimersByTime(PLAYER_LOAD_TIMEOUT_MS + 10); });
    expect(screen.getByTitle('Video player: Second')).toBeTruthy();

    act(() => { vi.advanceTimersByTime(PLAYER_LOAD_TIMEOUT_MS + 10); });
    expect(screen.getByText('No server could load this episode')).toBeTruthy();
  });

  test('a player that loads is not replaced', async () => {
    respond([{ id: 'anilut-0', server: 'First', embedUrl: RAVOK }, { id: 'anilut-1', server: 'Second', embedUrl: two }]);
    renderPlayer();
    const play = await screen.findByLabelText('Play video');
    vi.useFakeTimers();
    fireEvent.click(play);
    fireEvent.load(screen.getByTitle('Video player: Anilut Main'));
    act(() => { vi.advanceTimersByTime(PLAYER_LOAD_TIMEOUT_MS * 2); });
    expect(screen.getByTitle('Video player: Anilut Main')).toBeTruthy();
  });

  test('changing episode loads that episode’s servers', async () => {
    respond([{ id: 'anilut-0', server: 'Anilut 1', embedUrl: one }]);
    const { rerender } = renderPlayer();
    await screen.findByLabelText('Video server');
    rerender(<VideoPlayerSection animeDetails={anime} selectedEpisode={2} onEpisodeSelect={() => {}} onToggleAutoPlay={() => {}} onToggleAutoNext={() => {}} onToggleLight={() => {}} />);
    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(expect.stringContaining('episode=2&'), expect.anything()));
  });

  test('handles Zokoanime postMessage events, controls, and fullscreen bridge', async () => {
    const onWatchProgress = vi.fn();
    const onEpisodeComplete = vi.fn();
    const onNext = vi.fn();
    respondBackend([
      { id: 'zokoanime-1', server: 'Zokoanime (Sub)', provider: 'zokoanime', track: 'sub', embedUrl: ZOKO_SUB },
      { id: 'zokoanime-2', server: 'Zokoanime (HSub)', provider: 'zokoanime', track: 'hsub', embedUrl: 'https://zokoanime.video/stream/mal/21/1/hsub?color=e50914' },
    ]);
    respond([]);

    renderPlayer({ autoNext: true, onNext, onWatchProgress, onEpisodeComplete });
    // Automatically picks Sub track when Hindi has no servers
    fireEvent.click(await screen.findByLabelText('Play video'));
    const frame = screen.getByTitle('Video player: Zokoanime (Sub)');
    const postMessageMock = vi.fn();
    Object.defineProperty(frame, 'contentWindow', { value: { postMessage: postMessageMock }, configurable: true });

    const wrap = document.getElementById('player-wrap');
    wrap.requestFullscreen = vi.fn().mockResolvedValue(undefined);

    // Untrusted origin messages must be ignored
    act(() => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: 'https://evil.example',
        data: { channel: 'zokoanime', type: 'ended', auto_next: true },
      }));
    });
    expect(onNext).not.toHaveBeenCalled();

    // Ready reports fullscreen state
    act(() => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: ZOKOANIME_ORIGIN,
        data: { channel: 'zokoanime', type: 'ready' },
      }));
    });
    expect(postMessageMock).toHaveBeenCalledWith({ channel: 'zokoanime', type: 'fullscreen', active: false }, ZOKOANIME_ORIGIN);

    // Watching-log reports progress
    act(() => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: ZOKOANIME_ORIGIN,
        data: { channel: 'zokoanime', type: 'watching-log', currentTime: 123, duration: 1400 },
      }));
    });
    expect(onWatchProgress).toHaveBeenCalledWith(123, 1400);

    // Toggling Auto Skip sends postMessage without changing iframe src
    const srcBefore = frame.getAttribute('src');
    fireEvent.click(screen.getByLabelText('Auto Skip'));
    expect(postMessageMock).toHaveBeenCalledWith({ channel: 'zokoanime', type: 'autoskip', on: true }, ZOKOANIME_ORIGIN);
    expect(frame.getAttribute('src')).toBe(srcBefore);

    // Fullscreen enter request fullscreens outer wrapper
    act(() => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: ZOKOANIME_ORIGIN,
        data: { channel: 'zokoanime', type: 'fullscreen', request: 'enter' },
      }));
    });
    expect(wrap.requestFullscreen).toHaveBeenCalled();

    // Error falls back to the next server in Sub track
    act(() => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: ZOKOANIME_ORIGIN,
        data: { channel: 'zokoanime', type: 'error', message: 'stream unavailable' },
      }));
    });
    expect(screen.getByTitle('Video player: Zokoanime (HSub)')).toBeTruthy();

    // Ended triggers onEpisodeComplete + onNext when auto_next is enabled
    act(() => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: ZOKOANIME_ORIGIN,
        data: { channel: 'zokoanime', type: 'ended', auto_next: true },
      }));
    });
    expect(onEpisodeComplete).toHaveBeenCalled();
    expect(onNext).toHaveBeenCalledTimes(1);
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
