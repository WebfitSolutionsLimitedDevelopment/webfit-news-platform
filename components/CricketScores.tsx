import { getCricketBoard, ribbonBoard } from '@/lib/cricket';
import { CricketBoardCompact, CricketBoardFull } from './cricket/CricketBoard';
import { CricketWidgetFrame } from './cricket/CricketWidgetFrame';

/**
 * Cricket scores for the header strip (compact) and /live-cricket (full).
 * Our own scoreboard from CricketData.org when CRICKETDATA_API_KEY is set and
 * the provider answers; otherwise the old CricTimes widget, so the slot is never empty.
 */
export async function CricketScores({ compact = false }: { compact?: boolean }) {
  const all = await getCricketBoard().catch(() => null);
  if (compact) {
    // Header ribbon: New Zealand and India games only, and nothing at all rather than an empty or doubtful scoreboard.
    const board = ribbonBoard(all);
    return board ? <CricketBoardCompact initial={board}/> : null;
  }
  const board = all;
  if (!board) return <CricketWidgetFrame compact={compact}/>;
  return compact ? <CricketBoardCompact initial={board}/> : <CricketBoardFull initial={board}/>;
}
