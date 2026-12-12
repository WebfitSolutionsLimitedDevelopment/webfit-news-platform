import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EpaperBook } from '@/components/epaper/EpaperBook';
import { getEdition, isEditionKey } from '@/lib/epaper';

/**
 * The real front page of an edition and nothing else, scaled to the window.
 * The homepage's e-paper band shows this in a small frame (components/epaper/EpaperCoverFrame.tsx),
 * so its preview always matches page 1 of the paper.
 */
export const revalidate = 300;
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function EpaperCover({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isEditionKey(key)) notFound();
  const edition = await getEdition(key);
  if (!edition) notFound();
  return <>
    <style>{'html,body{margin:0;padding:0;background:#fff;overflow:hidden}'}</style>
    <EpaperBook edition={edition} shelf={[]} coverOnly/>
  </>;
}
