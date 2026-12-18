import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';

vi.mock('@/lib/api', () => ({ apiJson: vi.fn() }));
import { apiJson } from '@/lib/api';
import {
  isSafeEmbedUrl,
  aniEmbedSources,
  configureAniEmbed,
  ANIEMBED_ORIGIN,
  ZOKOANIME_ORIGIN,
} from '@/lib/embed';
import { VideoPlayerSection, PLAYER_LOAD_TIMEOUT_MS } from '@/components/watch/VideoPlayerSection';

const HOSTS = ['youtube.com', 'youtube-nocookie.com', 'vimeo.com', 'aniembed.se', 'zokoanime.video', 'ravok.buzz'];
const backups = ['sub', 'dub'].map(track => ({
  id: 'zokoanime-' + track, provider: 'zokoanime', track,
  server: track === 'sub' ? 'Zokoanime (Sub)' : 'Zokoanime (Dub)',
  embedUrl: ZOKOANIME_ORIGIN + '/stream/mal/52299/1/' + track,
}));
const YT = 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ';
const VIMEO = 'https://player.vimeo.com/video/76979871';
const ANI_SUB = 'https://aniembed.se/e/151807/1?lang=sub';
const RAVOK = 'https://ravok.buzz/video/hindi1';
const anime = { title: 'Example', _id: '6b0eab3185185c50f74f9142', image_url: '', episodes_list: [{ episode_number: 1, title: 'One' }, { episode_number: 2, title: 'Two' }] };

const catalogAnime = { ...anime, anime_id: 52299, anilist_id: 151807 };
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
    expect(isSafeEmbedUrl(ANI_SUB, HOSTS)).toBe(true);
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

  test('builds only valid AniList episodes and supported tracks', () => {
    const sources = aniEmbedSources(151807, 1);
    expect(sources.map(s => s.track)).toEqual(['sub', 'dub']);
    expect(sources[0].embedUrl).toBe(ANI_SUB);
    expect(configureAniEmbed(ANI_SUB, { time: 95.8, hasNext: true }))
      .toBe(ANI_SUB + '&autoplay=1&t=95&hasPrev=0&hasNext=1');
    expect(aniEmbedSources(undefined, 1)).toEqual([]);
    expect(aniEmbedSources(12, 1.5)).toEqual([]);
    expect(aniEmbedSources(0, 1)).toEqual([]);
    expect(isSafeEmbedUrl('https://aniembed.se/docs', HOSTS)).toBe(false);
    expect(isSafeEmbedUrl('https://sub.aniembed.se/e/123/4', HOSTS)).toBe(false);
    expect(isSafeEmbedUrl('https://zokoanime.video/stream/ani/12/1/sub', HOSTS)).toBe(true);
    expect(isSafeEmbedUrl('https://cdn.zokoanime.video/stream/mal/21/1/sub', HOSTS)).toBe(false);
    expect(isSafeEmbedUrl('https://zokoanime.video/docs', HOSTS)).toBe(false);
    expect(isSafeEmbedUrl(backups[0].embedUrl + '?untrusted=1', HOSTS)).toBe(false);
  });

  test('the frame policy permits both exact player origins without wildcard subdomains', async () => {
    const config = (await import('../next.config.mjs')).default;
    const [global] = await config.headers();
    const csp = global.headers.find(h => h.key === 'Content-Security-Policy').value;
    const frames = csp.split(';')[0].split(' ');
    expect(frames).toContain(ANIEMBED_ORIGIN);
    expect(frames).toContain(ZOKOANIME_ORIGIN);
    expect(frames).not.toContain('https://*.zokoanime.video');
    expect(frames).not.toContain('https://*.aniembed.se');
  });
});

describe('VideoPlayerSection', () => {
  test('shows ravok.buzz as the main Hindi server in a dropdown, with Dub/Sub/Hindi buttons below', async () => {
    respond([
      { id: 'anilut-0', server: 'Anilut 1', quality: 'HD', embedUrl: one },
      { id: 'anilut-1', server: 'Anilut 2', embedUrl: RAVOK },
    ]);
    renderPlayer({ animeDetails: catalogAnime });
    expect(screen.getByLabelText('Loading video servers')).toBeTruthy();

    const select = await screen.findByLabelText('Video server');
    expect(select.value).toBe('aniembed-sub');
    fireEvent.click(screen.getByRole('button', { name: 'Hindi' }));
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
    respond([
      { id: 'anilut-0', server: 'Anilut 1', embedUrl: RAVOK },
      { id: 'anilut-1', server: 'Anilut 2', embedUrl: one },
    ]);
    renderPlayer({ animeDetails: catalogAnime, autoNext: true, initialTime: 42, onNext: vi.fn() });
    fireEvent.click(await screen.findByRole('button', { name: 'Hindi' }));
    fireEvent.click(await screen.findByLabelText('Play video'));

    // Main Hindi server (ravok.buzz) plays first inside sandbox
    let frame = screen.getByTitle('Video player: Anilut Main');
    expect(frame.getAttribute('src')).toBe(RAVOK);
    expect(frame.getAttribute('sandbox')).not.toMatch(/allow-top-navigation/);
    expect(frame.getAttribute('sandbox')).not.toContain('allow-popups');
    expect(frame.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin');

    // Change secondary server via dropdown
    fireEvent.change(screen.getByLabelText('Video server'), { target: { value: 'anilut-1' } });
    frame = screen.getByTitle('Video player: Anilut 2');
    expect(frame.getAttribute('src')).toBe(one);

    // Switch to Sub track -> AniEmbed (Sub) inside sandbox
    fireEvent.click(screen.getByRole('button', { name: 'Sub' }));
    frame = screen.getByTitle('Video player: AniEmbed (Sub)');
    expect(frame.getAttribute('sandbox')).toBe('allow-scripts allow-same-origin allow-presentation');
    expect(frame.getAttribute('allow')).toContain('autoplay');
    expect(frame.getAttribute('src')).toBe('https://aniembed.se/e/151807/1?lang=sub&autoplay=1&t=42&hasPrev=0&hasNext=1');

    // Switch to Dub track -> AniEmbed (Dub)
    fireEvent.click(screen.getByRole('button', { name: 'Dub' }));
    frame = screen.getByTitle('Video player: AniEmbed (Dub)');
    expect(frame.getAttribute('src')).toBe('https://aniembed.se/e/151807/1?lang=dub&autoplay=1&t=42&hasPrev=0&hasNext=1');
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

  const send = (frame, name, data = {}, overrides = {}) => act(() => {
    window.dispatchEvent(new MessageEvent('message', {
      origin: ANIEMBED_ORIGIN, source: frame.contentWindow,
      data: { source: 'aniembed', version: 1, type: 'event', name, data }, ...overrides,
    }));
  });

  test('a loaded AniEmbed error page without media falls back to the same Dub episode', async () => {
    respondBackend(backups);
    respond([]);
    renderPlayer({ animeDetails: catalogAnime });
    const play = await screen.findByLabelText('Play video');
    fireEvent.click(screen.getByRole('button', { name: 'Dub' }));
    vi.useFakeTimers();
    fireEvent.click(play);
    const frame = screen.getByTitle('Video player: AniEmbed (Dub)');
    expect(new URL(frame.src).searchParams.get('lang')).toBe('dub');
    fireEvent.load(frame);
    send(frame, 'ready', {}, { origin: 'https://example.org' });
    act(() => vi.advanceTimersByTime(PLAYER_LOAD_TIMEOUT_MS + 10));
    expect(screen.getByTitle('Video player: Zokoanime (Dub)').src).toContain('/1/dub?');
  });

  test.each(['ready', 'play', 'progress'])('%s keeps AniEmbed active with a manual Sub backup', async name => {
    respondBackend(backups);
    respond([]);
    renderPlayer({ animeDetails: catalogAnime });
    const play = await screen.findByLabelText('Play video');
    vi.useFakeTimers();
    fireEvent.click(play);
    const frame = screen.getByTitle('Video player: AniEmbed (Sub)');
    fireEvent.load(frame);
    send(frame, name, { currentTime: 20 });
    act(() => vi.advanceTimersByTime(PLAYER_LOAD_TIMEOUT_MS + 10));
    expect(screen.getByTitle('Video player: AniEmbed (Sub)')).toBe(frame);
    fireEvent.click(screen.getByRole('button', { name: 'Try Zokoanime (Sub)' }));
    expect(screen.getByTitle('Video player: Zokoanime (Sub)').src).toContain('/1/sub?');
  });

  test('offers Zokoanime after AniEmbed for both tracks and keeps position on server changes', async () => {
    respondBackend(backups);
    respond([]);
    const onWatchProgress = vi.fn();
    const onNext = vi.fn();
    renderPlayer({ animeDetails: catalogAnime, autoPlay: true, autoNext: true, onNext, onWatchProgress });
    const frame = await screen.findByTitle('Video player: AniEmbed (Sub)');
    const select = screen.getByLabelText('Video server');
    expect([...select.options].map(o => o.text)).toEqual(['AniEmbed (Sub)', 'Zokoanime (Sub)']);
    send(frame, 'progress', { currentTime: 73.9, duration: 1450 });
    fireEvent.change(select, { target: { value: backups[0].id } });
    const backup = screen.getByTitle('Video player: Zokoanime (Sub)');
    expect(backup.src).toBe(backups[0].embedUrl + '?autoplay=1&time=73');
    expect(backup.hasAttribute('sandbox')).toBe(false);
    const zoko = (type, extra = {}) => send(backup, type, {}, {
      origin: ZOKOANIME_ORIGIN, data: { channel: 'zokoanime', type, ...extra },
    });
    send(backup, 'ended');
    expect(onNext).not.toHaveBeenCalled();
    zoko('time', { position: 84, duration: 1450 });
    zoko('pause');
    expect(onWatchProgress).toHaveBeenLastCalledWith(84, 1450, true);
    fireEvent.change(select, { target: { value: 'aniembed-sub' } });
    const primary = screen.getByTitle('Video player: AniEmbed (Sub)');
    expect(primary.src).toContain('&t=84&');
    expect(primary.hasAttribute('sandbox')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Dub' }));
    expect([...select.options].map(o => o.text)).toEqual(['AniEmbed (Dub)', 'Zokoanime (Dub)']);
    expect(select.value).toBe('aniembed-dub');
    send(screen.getByTitle('Video player: AniEmbed (Dub)'), 'error');
    expect(screen.getByTitle('Video player: Zokoanime (Dub)').src).toContain('/1/dub?');
  });

  test('accepts progress and completion only from the active AniEmbed frame', async () => {
    const onWatchProgress = vi.fn();
    const onEpisodeComplete = vi.fn();
    const onNext = vi.fn();
    respondBackend([
      { ...backups[0], embedUrl: 'https://zokoanime.video/stream/mal/52299/2/sub' },
      { ...backups[0], embedUrl: 'https://zokoanime.video/stream/mal/21/1/sub' },
      { ...backups[0], embedUrl: YT },
    ]);
    respond([]);
    renderPlayer({ animeDetails: catalogAnime, autoNext: true, onNext, onWatchProgress, onEpisodeComplete });
    fireEvent.click(await screen.findByLabelText('Play video'));
    const frame = screen.getByTitle('Video player: AniEmbed (Sub)');
    expect(screen.getByLabelText('Video server').options).toHaveLength(1);
    send(frame, 'ended', {}, { origin: 'https://evil.example' });
    send(frame, 'ended', {}, { source: window });
    send(frame, 'ended', {}, { source: null });
    send(frame, 'ended', {}, { data: { source: 'other', name: 'ended' } });
    send(frame, 'progress', { currentTime: Infinity });
    expect(onNext).not.toHaveBeenCalled();
    expect(onWatchProgress).not.toHaveBeenCalled();
    send(frame, 'progress', { currentTime: 123, duration: 1400 });
    send(frame, 'pause', { time: 125 });
    expect(onWatchProgress).toHaveBeenCalledWith(123, 1400, false);
    expect(onWatchProgress).toHaveBeenCalledWith(125, 1400, true);
    send(frame, 'ended');
    send(frame, 'ended');
    expect(onEpisodeComplete).toHaveBeenCalledWith(1400);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  test('supports manual player navigation and keeps Dub across episodes without stale resume time', async () => {
    const props = { animeDetails: catalogAnime, onPrev: vi.fn(), onNext: vi.fn(), autoNext: false };
    respond([]);
    const { rerender } = renderPlayer({ ...props, initialTime: 87 });
    fireEvent.click(await screen.findByLabelText('Play video'));
    fireEvent.click(screen.getByRole('button', { name: 'Dub' }));
    const frame = screen.getByTitle('Video player: AniEmbed (Dub)');
    send(frame, 'ended');
    expect(props.onNext).not.toHaveBeenCalled();
    send(frame, 'next');
    expect(props.onNext).toHaveBeenCalledOnce();
    rerender(<VideoPlayerSection {...props} selectedEpisode={2} onNext={null} />);
    const nextFrame = await screen.findByTitle('Video player: AniEmbed (Dub)');
    expect(nextFrame.src).toBe('https://aniembed.se/e/151807/2?lang=dub&autoplay=1&hasPrev=1&hasNext=0');
    send(nextFrame, 'previous');
    expect(props.onPrev).toHaveBeenCalledOnce();
  });

  test('maps a MAL-only title before playing and never guesses the AniList ID', async () => {
    fetch.mockImplementation(async url => Response.json(url === '/anilist-id?mal=52299' ? { id: 151807 } : { sources: [] }));
    renderPlayer({ animeDetails: { ...anime, anime_id: 52299 }, autoPlay: true });
    const frame = await screen.findByTitle('Video player: AniEmbed (Sub)');
    expect(frame.src).toContain(ANI_SUB);
    send(frame, 'error');
    expect(screen.getByText('No server could load this episode')).toBeTruthy();
  });

  test('respects a backend that explicitly disables AniEmbed', async () => {
    apiJson.mockResolvedValue({ aniEmbedEnabled: false, sources: [] });
    respond([]);
    renderPlayer({ animeDetails: catalogAnime });
    expect(await screen.findByText('Video Not Available')).toBeTruthy();
  });

  test('starts the approved player with both source APIs pending and adds late options without reloading', async () => {
    let finishHindi, finishBackend;
    apiJson.mockReturnValueOnce(new Promise(resolve => { finishBackend = resolve; }));
    fetch.mockReturnValueOnce(new Promise(resolve => { finishHindi = resolve; }));
    renderPlayer({ animeDetails: { ...catalogAnime, aniEmbedEnabled: true }, autoPlay: true });
    const frame = await screen.findByTitle('Video player: AniEmbed (Sub)');
    await act(async () => finishHindi(Response.json({ sources: [{ id: 'anilut-1', embedUrl: RAVOK }] })));
    expect(screen.getByRole('button', { name: 'Hindi' }).disabled).toBe(false);
    await act(async () => finishBackend({ sources: backups, allowedHosts: HOSTS }));
    expect(screen.getByLabelText('Video server').options).toHaveLength(2);
    expect(screen.getByTitle('Video player: AniEmbed (Sub)')).toBe(frame);
  });

  test('a slow Hindi request does not hold up the primary server on older APIs', async () => {
    fetch.mockReturnValueOnce(new Promise(() => {}));
    renderPlayer({ animeDetails: catalogAnime });
    fireEvent.click(await screen.findByLabelText('Play video'));
    expect(screen.getByTitle('Video player: AniEmbed (Sub)')).toBeTruthy();
  });

  test('AniList imports still play when both other source APIs fail', async () => {
    apiJson.mockRejectedValueOnce(new Error('offline'));
    fetch.mockRejectedValueOnce(new Error('offline'));
    renderPlayer({ animeDetails: { ...anime, anime_id: 10151807 }, autoPlay: true });
    expect((await screen.findByTitle('Video player: AniEmbed (Sub)')).src).toContain(ANI_SUB);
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
