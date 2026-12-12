'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * The homepage preview of the e-paper's front page: the real page 1 (/epaper/cover/[key]) in a
 * frame, loaded only when the band scrolls near. The simple drawing underneath shows until it's ready.
 */
export function EpaperCoverFrame({ editionKey, title, className, readyClass }: { editionKey: string; title: string; className: string; readyClass: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      if ((e.data as { type?: string })?.type === 'wf-epaper-cover-ready') setReady(true);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);
  return <iframe ref={frame} className={`${className} ${ready ? readyClass : ''}`} src={`/epaper/cover/${editionKey}`}
    title={title} loading="lazy" tabIndex={-1} aria-hidden="true"/>;
}
