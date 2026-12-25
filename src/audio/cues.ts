import { findTrack } from './clips';
import { findPiece } from './pieces';
import sections from './sections.json';
import { isTag, type Tag } from './tags';

/** A stretch of music with tags: part of a recording, or a whole built-in piece. */
export interface Cue {
  id: string;
  /** Recording this is cut from (an id in tracks.json), with start and end in seconds. */
  track?: string;
  start: number;
  end: number;
  /** Or a piece written for Story Shelf (an id in pieces.ts). */
  piece?: string;
  tags: Tag[];
}

/** What the grown-up changed on the tagging screen. Kept on this device until exported. */
export interface CueEdit {
  tags?: Tag[];
  start?: number;
  end?: number;
  checked?: boolean;
}
export type CueEdits = Record<string, CueEdit>;

/** The committed tags. */
export const BASE_CUES: Cue[] = (sections as unknown as Array<Partial<Cue> & { id: string; tags: Tag[] }>).map((s) => ({ start: 0, end: 0, ...s }));

export function applyEdits(cues: Cue[], edits: CueEdits): Cue[] {
  return cues.map((cue) => {
    const e = edits[cue.id];
    return e ? { ...cue, tags: e.tags ?? cue.tags, start: e.start ?? cue.start, end: e.end ?? cue.end } : cue;
  });
}

/** Reads edits from storage or a pasted export, dropping anything that doesn't fit. */
export function cleanEdits(raw: unknown): CueEdits {
  const out: CueEdits = {};
  if (!raw || typeof raw !== 'object') return out;
  const known = new Set(BASE_CUES.map((c) => c.id));
  for (const [id, value] of Object.entries(raw)) {
    if (!known.has(id) || !value || typeof value !== 'object') continue;
    const v = value as Record<string, unknown>;
    const edit: CueEdit = {};
    if (Array.isArray(v.tags)) edit.tags = v.tags.filter(isTag);
    if (typeof v.start === 'number' && v.start >= 0) edit.start = v.start;
    if (typeof v.end === 'number' && v.end > 0) edit.end = v.end;
    if (v.checked === true) edit.checked = true;
    out[id] = edit;
  }
  return out;
}

export function cueTitle(cue: Cue): { title: string; by: string } {
  if (cue.piece) return { title: findPiece(cue.piece)?.title ?? cue.piece, by: 'Written for Story Shelf' };
  const t = cue.track ? findTrack(cue.track) : undefined;
  return { title: t?.title ?? cue.id, by: t?.composer ?? '' };
}

/** 0 (nothing in common) to 1 (same tags). Extra tags on either side lower it. */
export function fit(page: readonly Tag[], music: readonly Tag[]): number {
  if (!page.length || !music.length) return 0;
  const shared = page.filter((t) => music.includes(t)).length;
  return shared / Math.sqrt(page.length * music.length);
}

/** Below this, nothing really fits and the page's mood picks the music instead. */
export const MIN_FIT = 0.4;
/** Music already playing stays on if it fits at least this well compared with the best choice. */
export const KEEP = 0.75;
/** The same, when the page's mood has not changed or the best choice is another part of the same recording. */
export const KEEP_SAME = 0.5;
/** Breaks near ties toward music not heard lately. Small, so a character's own tune still comes back. */
const RECENT_PENALTY = 0.1;

export interface Choice {
  cue: Cue;
  score: number;
}

/** Every cue that fits well enough, best first. */
export function rankCues(tags: readonly Tag[], cues: readonly Cue[], recent: readonly string[] = []): Choice[] {
  return cues
    .map((cue) => ({ cue, fit: fit(tags, cue.tags) }))
    .filter((c) => c.fit >= MIN_FIT)
    .map(({ cue, fit: f }) => ({ cue, score: recent.includes(cue.id) ? f - RECENT_PENALTY : f }))
    .sort((a, b) => b.score - a.score);
}

/**
 * Picks music for a page. The cue that is already playing wins unless something fits clearly better,
 * so the music changes when the story does and not on every page.
 */
export function chooseCue(tags: readonly Tag[], cues: readonly Cue[], currentId: string | null = null, recent: readonly string[] = [], sameMood = false): Cue | null {
  const best = rankCues(tags, cues, recent)[0]?.cue ?? null;
  const current = currentId ? cues.find((c) => c.id === currentId) : undefined;
  if (current && best) {
    const now = fit(tags, current.tags);
    const keep = sameMood || (current.track && current.track === best.track) ? KEEP_SAME : KEEP;
    if (now >= MIN_FIT && now >= fit(tags, best.tags) * keep) return current;
  }
  return best;
}

/** When a cue runs out while the reader is still on the page: carry on in the same recording if that fits, else pick again. */
export function nextCue(tags: readonly Tag[], cues: readonly Cue[], ended: Cue, recent: readonly string[] = []): Cue | null {
  const follows = ended.track ? cues.find((c) => c.track === ended.track && Math.abs(c.start - ended.end) < 3) : undefined;
  if (follows && fit(tags, follows.tags) >= MIN_FIT) return follows;
  return rankCues(tags, cues, [...recent, ended.id]).find((c) => c.cue.id !== ended.id)?.cue ?? ended;
}
