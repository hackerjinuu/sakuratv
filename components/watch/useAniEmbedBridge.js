'use client';
import { useEffect, useRef } from 'react';
import { ANIEMBED_ORIGIN } from '@/lib/embed';

// AniEmbed v1 events (https://aniembed.se/#docs). Only the current iframe
// can report playback or request navigation, even with multiple players open.
export function useAniEmbedBridge({ src, iframeRef, onProgress, onEnded, onNext, onPrev, onError }) {
  const callbacks = useRef({});
  callbacks.current = { onProgress, onEnded, onNext, onPrev, onError };

  useEffect(() => {
    if (!src) return;
    let duration = 0;
    let ended = false;
    const onMessage = event => {
      const player = iframeRef.current?.contentWindow;
      if (!player || event.source !== player || event.origin !== ANIEMBED_ORIGIN) return;
      const message = event.data;
      if (message?.source !== 'aniembed' || (message.version != null && message.version !== 1)) return;
      const { name, data } = message;
      const cb = callbacks.current;
      if (Number.isFinite(data?.duration) && data.duration > 0) duration = data.duration;
      switch (name) {
        case 'play':
          ended = false;
          break;
        case 'progress':
        case 'seeked':
        case 'pause': {
          const time = data?.currentTime ?? data?.time ?? data?.position;
          if (!ended && Number.isFinite(time) && time >= 0 && (!duration || time <= duration)) {
            cb.onProgress?.(time, duration, name !== 'progress');
          }
          break;
        }
        case 'ended':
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
          cb.onError?.();
          break;
        default:
          break;
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [src, iframeRef]);
}
