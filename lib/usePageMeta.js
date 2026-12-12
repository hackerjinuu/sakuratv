'use client';
import { useEffect } from 'react';
import { SITE_NAME } from '@/lib/site';

/**
 * Sets the browser tab title ("Devils' Crest – sakuraTV") and the page
 * description for pages whose content loads in the browser (anime, watch,
 * profiles). Pass nothing until the data has loaded.
 */
export function usePageMeta(title, description) {
  useEffect(() => {
    if (!title) return;
    document.title = `${title} – ${SITE_NAME}`;
    if (description) {
      let tag = document.querySelector('meta[name="description"]');
      if (!tag) {
        tag = document.createElement('meta');
        tag.name = 'description';
        document.head.appendChild(tag);
      }
      tag.content = description.replace(/\s+/g, ' ').trim().slice(0, 160);
    }
  }, [title, description]);
}
