import { BASE_CUES, applyEdits, chooseCue, cueTitle, type Cue, type CueEdit } from './audio/cues';
import type { MusicEngine } from './audio/engine';
import { TAG_GROUPS, type Tag } from './audio/tags';
import { BOOKS } from './books';
import { h } from './dom';
import type { Action } from './input';
import { loadCueEdits, saveCueEdits } from './settings';

const NUDGE = 0.5;
let position = 0;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Pages where this is the first choice, reading each book from the start. Pages with their own named track are left out. */
function pagesFor(cue: Cue, cues: Cue[]): string[] {
  return BOOKS.flatMap((book) => {
    let current: string | null = null;
    const pages: number[] = [];
    book.pages.forEach((page, i) => {
      if (page.track) {
        current = null;
        return;
      }
      current = chooseCue(page.tags, cues, current, [], book.pages[i - 1]?.mood === page.mood)?.id ?? null;
      if (current === cue.id) pages.push(i + 1);
    });
    return pages.length ? [`${book.title.replace('The Tale of ', '')}: page ${pages.join(', ')}`] : [];
  });
}

/**
 * Grown-up screen: play one piece of music at a time and pick the words that describe it.
 * Changes are used right away on this device, and can be copied out to go into the repo.
 */
export function renderTagger(root: HTMLElement, engine: MusicEngine, unlock: () => Promise<void>): (action: Action) => void {
  const edits = loadCueEdits();
  const card = h('section', { className: 'tag-card' });
  const status = h('p', { className: 'tag-status', role: 'status' });
  const main = h('main', { className: 'tagger' }, card, status);
  root.append(main);
  engine.setMusicOnHold();

  const cues = () => applyEdits(BASE_CUES, edits);
  const save = () => {
    saveCueEdits(edits);
    engine.setCueEdits(edits);
  };
  const change = (id: string, edit: CueEdit) => {
    edits[id] = { ...edits[id], ...edit };
    save();
  };

  const play = async (cue: Cue, from = 0) => {
    await unlock();
    engine.preview({ ...cue, start: cue.start + from });
    draw();
  };

  const move = (delta: number, keepPlaying = engine.isPreviewing) => {
    engine.stopPreview();
    position = (position + delta + BASE_CUES.length) % BASE_CUES.length;
    status.textContent = '';
    draw();
    if (keepPlaying) void play(cues()[position]);
  };

  const share = async () => {
    const json = JSON.stringify(edits, null, 1);
    try {
      await navigator.clipboard.writeText(json);
      status.textContent = 'Copied. Paste it to Claude, or save it to a file and run scripts/apply-tags.mjs.';
    } catch {
      const box = h('textarea', { className: 'tag-export', readonly: true, 'aria-label': 'Your tags' }, json);
      status.replaceChildren('Copy this text:', box);
      box.select();
    }
  };

  const bar = h('div', { className: 'progress-fill', style: 'width:0' });

  function nudge(label: string, value: number, set: (v: number) => void) {
    return h(
      'div',
      { className: 'tag-nudge' },
      h('span', {}, `${label} ${value.toFixed(1)}s`),
      h('button', { type: 'button', 'aria-label': `${label} earlier`, onClick: () => set(value - NUDGE) }, '−'),
      h('button', { type: 'button', 'aria-label': `${label} later`, onClick: () => set(value + NUDGE) }, '+'),
    );
  }

  function draw() {
    const all = cues();
    const cue = all[position];
    const { title, by } = cueTitle(cue);
    const siblings = cue.track ? all.filter((c) => c.track === cue.track) : [];
    const checked = BASE_CUES.filter((c) => edits[c.id]?.checked).length;
    const pages = pagesFor(cue, all);
    const playing = engine.isPreviewing;

    const chips = Object.entries(TAG_GROUPS).map(([group, tags]) =>
      h(
        'div',
        { className: 'tag-group', role: 'group', 'aria-label': group },
        h('h3', {}, group),
        ...tags.map((tag: Tag) => {
          const on = cue.tags.includes(tag);
          return h('button', { type: 'button', className: on ? 'tag on' : 'tag', 'aria-pressed': String(on), onClick: () => {
            change(cue.id, { tags: on ? cue.tags.filter((t) => t !== tag) : [...cue.tags, tag] });
            draw();
          } }, tag);
        }),
      ),
    );

    card.replaceChildren(
      h('p', { className: 'tag-count' }, `${position + 1} of ${all.length}, ${checked} checked${edits[cue.id]?.checked ? ' (this one is checked)' : ''}`),
      h('h1', {}, title),
      h('p', { className: 'byline' }, [by, siblings.length > 1 ? `part ${siblings.findIndex((c) => c.id === cue.id) + 1} of ${siblings.length}` : '', cue.track ? `${clock(cue.start)} to ${clock(cue.end)}` : ''].filter(Boolean).join(', ')),
      h(
        'div',
        { className: 'tag-play' },
        h('button', { type: 'button', className: 'big-btn', onClick: () => {
          if (playing) {
            engine.stopPreview();
            draw();
          } else void play(cue);
        } }, playing ? 'Stop' : 'Play'),
        cue.track
          ? h('button', { type: 'button', className: 'link-btn', onClick: () => void play(cue, Math.max(0, cue.end - cue.start - 6)) }, 'Hear the ending')
          : null,
        h('div', { className: 'progress' }, bar),
      ),
      ...chips,
      h('p', { className: 'tag-pages' }, pages.length ? `First choice for ${pages.join('; ')}.` : 'Not the first choice for any page. It can still come up when a page runs long.'),
      cue.track
        ? h(
            'details',
            { className: 'credits' },
            h('summary', {}, 'Move the cut points'),
            nudge('Start', cue.start, (v) => {
              if (v < 0 || v > cue.end - 8) return;
              change(cue.id, { start: Math.round(v * 10) / 10 });
              void play({ ...cue, start: v });
              draw();
            }),
            nudge('End', cue.end, (v) => {
              if (v < cue.start + 8) return;
              change(cue.id, { end: Math.round(v * 10) / 10 });
              void play({ ...cue, end: v }, Math.max(0, v - cue.start - 4));
              draw();
            }),
          )
        : '',
      h(
        'div',
        { className: 'tag-nav tag-main' },
        h('button', { type: 'button', className: 'link-btn', onClick: () => move(-1) }, 'Back'),
        h('button', { type: 'button', className: 'big-btn', onClick: () => {
          change(cue.id, { tags: cue.tags, checked: true });
          move(1);
        } }, 'Tags are right, next'),
        h('button', { type: 'button', className: 'link-btn', onClick: () => move(1) }, 'Skip'),
      ),
      h(
        'div',
        { className: 'tag-nav' },
        h('button', { type: 'button', className: 'link-btn', onClick: () => void share() }, 'Copy all my tags'),
        edits[cue.id]
          ? h('button', { type: 'button', className: 'link-btn', onClick: () => {
              delete edits[cue.id];
              save();
              draw();
            } }, 'Undo my changes to this one')
          : null,
      ),
    );
  }

  draw();
  let was = engine.isPreviewing;
  const timer = window.setInterval(() => {
    if (!main.isConnected) {
      window.clearInterval(timer);
      engine.stopPreview();
      return;
    }
    const cue = cues()[position];
    const length = cue.track ? cue.end - cue.start : 60;
    bar.style.width = engine.isPreviewing ? `${Math.min(100, ((engine.state.position + engine.previewOffset(cue)) / length) * 100)}%` : '0';
    if (was !== engine.isPreviewing) {
      was = engine.isPreviewing;
      draw();
    }
  }, 250);

  return (action) => move(action === 'prev' ? -1 : 1);
}
