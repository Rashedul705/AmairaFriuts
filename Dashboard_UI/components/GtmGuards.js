'use client';

import { useEffect } from 'react';

export default function GtmGuards() {
  useEffect(() => {
    const scrubUndefinedGtag = () => {
      document.querySelectorAll('script[src*="googletagmanager.com/gtag/js"]').forEach((script) => {
        const src = script.getAttribute('src') || '';
        if (src.includes('id=undefined') || src.endsWith('id=') || /[?&]id=(&|$)/.test(src)) {
          script.remove();
        }
      });
    };

    scrubUndefinedGtag();
    const observer = new MutationObserver(scrubUndefinedGtag);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return null;
}
