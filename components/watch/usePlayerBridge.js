'use client';
import { useEffect, useRef } from 'react';
import { ANIEMBED_ORIGIN, ZOKOANIME_ORIGIN } from '@/lib/embed';

// Both providers emit playback updates, but use different postMessage envelopes.
function playerEvent(origin, message) {
  if (origin === ANIEMBED_ORIGIN && message?.source === 'aniembed'
    && (message.version == null || message.version === 1)) return message;
  if (origin !== ZOKOANIME_ORIGIN || message?.channel !== 'zokoanime') return null;
  switch (message.type) {
    case 'time':
    case 'watching-log':
      return { name: 'progress', data: message };
    case 'play':
    case 'pause':
    case 'seeked':
    case 'ended':
    case 'error':
      return { name: message.type, data: message };
    default:
      return null;
  }
}

export function usePlayerBridge({ src, iframeRef, onProgress, onEnded, onNext, onPrev, onError, startupTimeoutMs, onStartupTimeout, onReady }) {
  const callbacks = useRef({});
  callbacks.current = { onProgress, onEnded, onNext, onPrev, onError, onStartupTimeout, onReady };

  useEffect(() => {
    if (!src) return;
    const origin = new URL(src).origin;
    // AniEmbed's no-provider page also fires iframe load. Wait for media events.
    let timer = origin === ANIEMBED_ORIGIN && startupTimeoutMs
      ? setTimeout(() => callbacks.current.onStartupTimeout?.(), startupTimeoutMs)
      : null;
    const mediaReady = () => {
      if (timer === null) return;
      clearTimeout(timer);
      timer = null;
      callbacks.current.onReady?.();
    };
    let duration = 0;
    let lastTime = 0;
    let ended = false;
    const onMessage = event => {
      const player = iframeRef.current?.contentWindow;
      if (!player || event.source !== player || event.origin !== origin) return;
      const message = playerEvent(origin, event.data);
      if (!message) return;
      const { name, data } = message;
      const cb = callbacks.current;
      if (Number.isFinite(data?.duration) && data.duration > 0) duration = data.duration;
      switch (name) {
        case 'ready':
          mediaReady();
          break;
        case 'play':
          mediaReady();
          ended = false;
          break;
        case 'progress':
        case 'seeked':
        case 'pause': {
          const time = data?.currentTime ?? data?.time ?? data?.position
            ?? (name === 'pause' && lastTime > 0 ? lastTime : undefined);
          if (!ended && Number.isFinite(time) && time >= 0 && (!duration || time <= duration)) {
            mediaReady();
            lastTime = time;
            cb.onProgress?.(time, duration, name !== 'progress');
          }
          break;
        }
        case 'ended':
          mediaReady();
          if (!ended) {
            ended = true;
            cb.onEnded?.(duration);
          }
          break;
        case 'next':
          cb.onNext?.();
          break;
        case 'previous':
          cb.onPrev?.();
          break;
        case 'error':
          clearTimeout(timer);
          cb.onError?.();
          break;
        default:
          break;
      }
    };

    window.addEventListener('message', onMessage);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
    };
  }, [src, iframeRef, startupTimeoutMs]);
}
