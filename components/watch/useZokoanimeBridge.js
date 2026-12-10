'use client';
import { useCallback, useEffect, useRef } from 'react';
import { ZOKOANIME_ORIGIN } from '@/lib/embed';

/**
 * Bridges postMessage events and commands with a Zokoanime /stream/ iframe,
 * including fullscreen-across-episodes on the outer player wrapper.
 * See: https://zokoanime.video/docs (Player Events)
 */
export function useZokoanimeBridge({
  active,
  iframeRef,
  wrapRef,
  autoPlay,
  autoSkip,
  autoNext,
  onReady,
  onPlay,
  onPause,
  onProgress,
  onSeeked,
  onSkipped,
  onEnded,
  onComplete,
  onState,
  onError,
}) {
  const callbacksRef = useRef({});
  callbacksRef.current = {
    onReady,
    onPlay,
    onPause,
    onProgress,
    onSeeked,
    onSkipped,
    onEnded,
    onComplete,
    onState,
    onError,
  };

  const sendCommand = useCallback((msg) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({ channel: 'zokoanime', ...msg }, ZOKOANIME_ORIGIN);
  }, [iframeRef]);

  const tellFullscreen = useCallback(() => {
    if (!active || typeof document === 'undefined') return;
    const isFullscreen = Boolean(wrapRef.current) && document.fullscreenElement === wrapRef.current;
    sendCommand({ type: 'fullscreen', active: isFullscreen });
  }, [active, wrapRef, sendCommand]);

  useEffect(() => {
    if (!active) return undefined;

    const onFullscreenChange = () => tellFullscreen();

    const onMessage = (event) => {
      if (event.origin !== ZOKOANIME_ORIGIN) return;
      const win = iframeRef.current?.contentWindow;
      if (win && event.source && event.source !== win) return;
      const msg = event.data;
      if (!msg || typeof msg !== 'object' || msg.channel !== 'zokoanime') return;

      const cb = callbacksRef.current;
      switch (msg.type) {
        case 'ready':
          tellFullscreen();
          cb.onReady?.(msg);
          break;
        case 'play':
          cb.onPlay?.(msg);
          break;
        case 'pause':
          cb.onPause?.(msg);
          break;
        case 'time':
          if (typeof msg.position === 'number') {
            cb.onProgress?.({
              currentTime: msg.position,
              duration: typeof msg.duration === 'number' ? msg.duration : 0,
              percent: msg.percent,
            });
          }
          break;
        case 'watching-log':
          if (typeof msg.currentTime === 'number') {
            cb.onProgress?.({
              currentTime: msg.currentTime,
              duration: typeof msg.duration === 'number' ? msg.duration : 0,
            });
          }
          break;
        case 'seeked':
          cb.onSeeked?.(msg);
          break;
        case 'skipped':
          cb.onSkipped?.(msg);
          break;
        case 'ended':
          cb.onEnded?.(msg);
          break;
        case 'complete':
          cb.onComplete?.(msg);
          break;
        case 'state':
          cb.onState?.(msg);
          break;
        case 'error':
          cb.onError?.(msg);
          break;
        case 'fullscreen':
          if (msg.request === 'enter' && wrapRef.current?.requestFullscreen) {
            Promise.resolve(wrapRef.current.requestFullscreen()).then(tellFullscreen, tellFullscreen);
          } else if (msg.request === 'exit' && document.exitFullscreen) {
            Promise.resolve(document.exitFullscreen()).then(tellFullscreen, tellFullscreen);
          }
          break;
        default:
          break;
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('message', onMessage);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('message', onMessage);
    };
  }, [active, iframeRef, wrapRef, tellFullscreen]);

  // Keep player flags synced via postMessage when toggles change mid-playback.
  useEffect(() => {
    if (active && typeof autoPlay === 'boolean') sendCommand({ type: 'autoplay', on: autoPlay });
  }, [active, autoPlay, sendCommand]);

  useEffect(() => {
    if (active && typeof autoSkip === 'boolean') sendCommand({ type: 'autoskip', on: autoSkip });
  }, [active, autoSkip, sendCommand]);

  useEffect(() => {
    if (active && typeof autoNext === 'boolean') sendCommand({ type: 'autonext', on: autoNext });
  }, [active, autoNext, sendCommand]);

  return { sendCommand, tellFullscreen };
}
