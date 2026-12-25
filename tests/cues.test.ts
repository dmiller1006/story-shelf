import { describe, expect, it } from 'vitest';
import { applyEdits, BASE_CUES, chooseCue, cleanEdits, fit, MIN_FIT, nextCue, rankCues, type Cue } from '../src/audio/cues';
import { findTrack } from '../src/audio/clips';
import { findPiece, PIECES } from '../src/audio/pieces';
import { TAGS } from '../src/audio/tags';
import { chordTone, degreeToMidi, parseHits, parsePattern } from '../src/audio/theory';
import { BOOKS } from '../src/books';

const cue = (id: string, tags: string[], extra: Partial<Cue> = {}) => ({ id, start: 0, end: 30, tags, ...extra }) as Cue;

describe('sections.json', () => {
  it('has unique ids, known tags and a real source for each', () => {
    expect(new Set(BASE_CUES.map((c) => c.id)).size).toBe(BASE_CUES.length);
    for (const c of BASE_CUES) {
      expect(c.tags.length, c.id).toBeGreaterThan(0);
      for (const t of c.tags) expect(TAGS, c.id).toContain(t);
      if (c.piece) expect(findPiece(c.piece), c.id).toBeDefined();
      else {
        expect(findTrack(c.track!), c.id).toBeDefined();
        expect(c.end - c.start, c.id).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it('never overlaps two sections of one recording', () => {
    for (const a of BASE_CUES) {
      for (const b of BASE_CUES) {
        if (a !== b && a.track && a.track === b.track && a.start <= b.start) expect(b.start, `${a.id} and ${b.id}`).toBeGreaterThanOrEqual(a.end - 0.05);
      }
    }
  });
});

describe('matching', () => {
  const cues = [cue('calm', ['cozy', 'gentle']), cue('fast', ['running', 'danger']), cue('calm2', ['cozy', 'gentle', 'still'])] as Cue[];

  it('scores shared tags from 0 to 1', () => {
    expect(fit(['cozy', 'gentle'], ['gentle', 'cozy'])).toBeCloseTo(1);
    expect(fit(['cozy'], ['running'])).toBe(0);
    expect(fit([], ['running'])).toBe(0);
  });

  it('picks the best fit, or nothing when nothing fits', () => {
    expect(chooseCue(['running', 'danger'], cues)?.id).toBe('fast');
    expect(chooseCue(['farmyard'], cues)).toBeNull();
  });

  it('keeps the music going when it still fits, and changes it when it does not', () => {
    expect(chooseCue(['cozy', 'gentle'], cues, 'calm2')?.id).toBe('calm2');
    expect(chooseCue(['running', 'danger'], cues, 'calm2')?.id).toBe('fast');
  });

  it('prefers music not heard recently', () => {
    const twins = [cue('one', ['sad']), cue('two', ['sad'])];
    expect(rankCues(['sad'], twins, ['one'])[0].cue.id).toBe('two');
    // But a tune that fits much better still comes back.
    expect(rankCues(['cozy', 'gentle', 'still'], cues, ['calm2'])[0].cue.id).toBe('calm2');
  });

  it('carries on into the next part of the same recording, or moves to other music', () => {
    const parts = [cue('a-1', ['cozy'], { track: 'a' }), cue('a-2', ['cozy'], { track: 'a', start: 30, end: 60 }), cue('b', ['cozy'])];
    expect(nextCue(['cozy'], parts, parts[0])?.id).toBe('a-2');
    expect(nextCue(['cozy'], parts, parts[1])?.id).not.toBe('a-2');
    expect(nextCue(['cozy'], [parts[2]], parts[2])?.id).toBe('b');
  });

  it('applies edits and ignores bad ones', () => {
    const id = BASE_CUES[0].id;
    const edits = cleanEdits({ [id]: { tags: ['night', 'nonsense'], start: 2, checked: true }, nope: { tags: ['night'] } });
    expect(Object.keys(edits)).toEqual([id]);
    const [first] = applyEdits(BASE_CUES, edits);
    expect(first.tags).toEqual(['night']);
    expect(first.start).toBe(2);
    expect(cleanEdits('junk')).toEqual({});
  });
});

it.each(BOOKS.map((b) => [b.id, b] as const))('%s: every page has tags and music that fits', (_id, book) => {
  book.pages.forEach((p, i) => {
    const where = `page ${i + 1}`;
    expect(p.tags.length, where).toBeGreaterThanOrEqual(1);
    for (const t of p.tags) expect(TAGS, where).toContain(t);
    expect(rankCues(p.tags, BASE_CUES)[0]?.score ?? 0, where).toBeGreaterThanOrEqual(MIN_FIT);
  });
});

describe.each(PIECES.map((p) => [p.id, p] as const))('piece %s', (_id, piece) => {
  const perBar = piece.steps ?? 16;

  it('has full bars everywhere and a tune as long as its chords', () => {
    for (const bar of [...piece.melody, piece.bass, ...(piece.arp ? [piece.arp] : [])]) expect(parsePattern(bar).steps).toBe(perBar);
    for (const hits of [piece.hat, piece.drum]) if (hits) expect(parseHits(hits).steps).toBe(perBar);
    expect(piece.melody.length).toBe(piece.chords.length);
  });

  it('starts every bar on a note of its chord', () => {
    piece.melody.forEach((bar, i) => {
      const first = parsePattern(bar).notes[0];
      if (!first || first.step !== 0) return;
      const pitch = degreeToMidi(0, piece.scale, first.value) % 12;
      const chord = [0, 1, 2].map((n) => chordTone(0, piece.scale, piece.chords[i], n) % 12);
      expect(chord, `bar ${i + 1}`).toContain(pitch);
    });
  });

  it('stays in a range small speakers can play', () => {
    for (const bar of piece.melody) {
      for (const n of parsePattern(bar).notes) {
        const midi = degreeToMidi(piece.root + 12, piece.scale, n.value);
        expect(midi).toBeGreaterThanOrEqual(55);
        expect(midi).toBeLessThanOrEqual(90);
      }
    }
  });

  it('is tagged so pages can use it', () => {
    expect(BASE_CUES.some((c) => c.piece === piece.id)).toBe(true);
  });
});

it('music changes with the story, not on every page', () => {
  for (const book of BOOKS) {
    let current: string | null = null;
    let changes = 0;
    book.pages.forEach((p, i) => {
      const next: string | null = chooseCue(p.tags, BASE_CUES, current, [], book.pages[i - 1]?.mood === p.mood)?.id ?? null;
      if (next !== current) changes += 1;
      current = next;
    });
    // Squirrel Nutkin is the busiest: rude squirrel and silent owl take turns almost every page.
    expect(changes / book.pages.length, book.id).toBeLessThan(0.85);
  }
});
