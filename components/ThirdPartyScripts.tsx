'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useReadingGate } from './useReadingGate';

/** The newsroom CMS and sign-in pages never load ads or analytics. */
const PRIVATE_PATHS = /^\/(admin|login|epaper\/cover)(\/|$)/;
/**
 * No Google ads on these pages: the homepage (front page shows only Webfit's own booked ads,
 * Google ads start when a reader opens a story) and the e-paper (its own booked ads only).
 */
const AD_FREE_PATHS = /^\/(?:$|epaper(?:\/|$))/;

const GA_MEASUREMENT_ID = 'G-YP1WWRYGHY';

/**
 * Analytics and AdSense, skipped inside the Webfit News app. The app check
 * used to read request headers on the server, which made every page on the
 * site uncacheable; the browser can check its own user agent instead.
 */
/**
 * AdSense Auto ads (including Google's anchor bar and full-screen vignette)
 * load only after 10 seconds of reading with the tab visible, and only once
 * the reader has scrolled, tapped or pressed a key (useReadingGate). Loaded
 * at once they covered the opening screen; loaded before any interaction they
 * pushed the story down (CLS ~0.2, Google's limit is 0.1).
 */
export function ThirdPartyScripts() {
  const pathname = usePathname() || '';
  const isPrivate = PRIVATE_PATHS.test(pathname);
  const adFree = isPrivate || AD_FREE_PATHS.test(pathname);
  const [load, setLoad] = useState(false);
  useEffect(() => {
    setLoad(!isPrivate && !navigator.userAgent.includes('WebfitNewsApp'));
    // Arriving in the CMS from a public page (e.g. the Newsroom link) keeps the
    // AdSense script that page loaded, and its anchor ads cover the editor.
    // One clean reload drops it; the fresh load never fetches ads.
    // The same goes for the e-paper and the homepage: Google's anchor and in-page ads would carry over.
    if (adFree && document.querySelector('script[src*="adsbygoogle"]')) window.location.reload();
  }, [isPrivate, adFree]);
  const adsReady = useReadingGate(load && !adFree);
  if (!load) return null;
  return <>
    <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive"/>
    <Script id="google-analytics" strategy="afterInteractive">
      {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`}
    </Script>
    {adsReady && !adFree ? <Script async strategy="afterInteractive" src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9134063543493779" crossOrigin="anonymous"/> : null}
  </>;
}
