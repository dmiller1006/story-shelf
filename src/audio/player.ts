import { MOOD_DEFS, type Mood, type MoodDef } from './moods';
import { chordTone, degreeToMidi, midiToFreq, parseHits, parsePattern, type PatternNote } from './theory';
import type { Piece } from './pieces';
import * as inst from './instruments';

type Layer = 'pad' | 'bass' | 'arp' | 'melody' | 'perc';
const THIN_LAYERS: Layer[] = ['melody', 'arp', 'perc'];

function notesByStep(pattern: string, perBar: number): Map<number, PatternNote[]> {
  const { steps, notes } = parsePattern(pattern);
  if (steps !== perBar) throw new Error(`Pattern needs ${perBar} steps: "${pattern}"`);
  const map = new Map<number, PatternNote[]>();
  for (const n of notes) map.set(n.step, [...(map.get(n.step) ?? []), n]);
  return map;
}

function hitSet(pattern: string | undefined, perBar: number): Set<number> {
  if (!pattern) return new Set();
  const { steps, hits } = parseHits(pattern);
  if (steps !== perBar) throw new Error(`Pattern needs ${perBar} steps: "${pattern}"`);
  return new Set(hits);
}

/**
 * Plays one mood as a loop. A player owns its own gain bus so two players
 * can overlap while one fades out and the next fades in.
 */
export class MoodPlayer {
  /** The page's mood. Changes if the music carries on over a page with another mood. */
  mood: Mood;
  readonly def: MoodDef;
  readonly bus: GainNode;
  private readonly layers: Record<Layer, GainNode>;
  private readonly melody: Map<number, PatternNote[]>[];
  private readonly bass: Map<number, PatternNote[]>;
  private readonly arp: Map<number, PatternNote[]> | null;
  private readonly hats: Set<number>;
  private readonly drums: Set<number>;
  private readonly stepDur: number;
  private readonly perBar: number;
  private readonly perBeat: number;
  private step = 0;
  private nextTime: number;
  private stopTime = Infinity;
  thin = false;
  readonly failed = false;

  constructor(private readonly kit: inst.Kit, out: AudioNode, mood: Mood, startTime: number, fadeIn?: number, private readonly cue?: { id: string; piece: Piece }) {
    const ctx = kit.ctx;
    this.mood = mood;
    this.def = cue?.piece ?? MOOD_DEFS[mood];
    this.perBar = this.def.steps ?? 16;
    this.perBeat = this.def.stepsPerBeat ?? 4;
    this.stepDur = 60 / this.def.bpm / this.perBeat;
    this.nextTime = startTime;
    this.bus = ctx.createGain();
    this.bus.connect(out);
    const fade = fadeIn ?? this.def.fadeIn;
    this.bus.gain.setValueAtTime(0, ctx.currentTime);
    this.bus.gain.setValueAtTime(0, startTime);
    this.bus.gain.linearRampToValueAtTime(1, startTime + fade);
    const layer = (level: number) => {
      const g = ctx.createGain();
      g.gain.value = level;
      g.connect(this.bus);
      return g;
    };
    const { levels } = this.def;
    this.layers = {
      pad: layer(levels.pad),
      bass: layer(levels.bass),
      arp: layer(levels.arp),
      melody: layer(levels.melody),
      perc: layer(levels.perc),
    };
    this.melody = this.def.melody.map((bar) => notesByStep(bar, this.perBar));
    this.bass = notesByStep(this.def.bass, this.perBar);
    this.arp = this.def.arp ? notesByStep(this.def.arp, this.perBar) : null;
    this.hats = hitSet(this.def.hat, this.perBar);
    this.drums = hitSet(this.def.drum, this.perBar);
  }

  get finished(): boolean {
    return this.kit.ctx.currentTime > this.stopTime;
  }

  get key(): string {
    return this.cue ? `cue:${this.cue.id}` : this.mood;
  }

  get cueId(): string | null {
    return this.cue?.id ?? null;
  }

  /** A written piece is over after two times through. Mood loops go on forever. */
  get ending(): boolean {
    return !!this.cue && this.step >= this.perBar * this.melody.length * 2;
  }

  /** Seconds into the piece. */
  get position(): number {
    return this.step * this.stepDur;
  }

  /** Schedules every step that starts before `until` (seconds, context time). */
  scheduleUntil(until: number) {
    while (this.nextTime < until && this.nextTime < this.stopTime) {
      this.scheduleStep(this.step, this.nextTime);
      this.step += 1;
      this.nextTime += this.stepDur;
    }
  }

  fadeOut(seconds: number) {
    const ctx = this.kit.ctx;
    const now = ctx.currentTime;
    const g = this.bus.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0, now + seconds);
    this.stopTime = Math.min(this.stopTime, now + seconds);
  }

  /** Drops melody, arpeggio and percussion, leaving a soft bed of pad and bass. */
  setThin(thin: boolean, seconds = 4) {
    if (thin === this.thin) return;
    this.thin = thin;
    const now = this.kit.ctx.currentTime;
    for (const name of THIN_LAYERS) {
      const g = this.layers[name].gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(thin ? 0 : this.def.levels[name], now + seconds);
    }
  }

  disconnect() {
    this.bus.disconnect();
  }

  private scheduleStep(step: number, t: number) {
    const { def, kit, layers } = this;
    const bar = Math.floor(step / this.perBar);
    const s = step % this.perBar;
    const chord = def.chords[bar % def.chords.length];
    const barDur = this.stepDur * this.perBar;

    if (def.pad && s === 0 && def.levels.pad > 0) {
      const freqs = [0, 1, 2].map((i) => midiToFreq(chordTone(def.root, def.scale, chord, i)));
      inst.pad(kit, layers.pad, freqs, t, barDur * 0.95, 0.9);
    }

    for (const n of this.bass.get(s) ?? []) {
      const f = midiToFreq(chordTone(def.root - 12, def.scale, chord, n.value));
      if (def.bassVoice === 'pizz') inst.pizzBass(kit, layers.bass, f, t, 0.8);
      else inst.softBass(kit, layers.bass, f, t, n.length * this.stepDur, 0.22); // sustained, so much quieter than a pluck
    }

    for (const n of this.arp?.get(s) ?? []) {
      const f = midiToFreq(chordTone(def.root + 12, def.scale, chord, n.value));
      inst.musicBox(kit, layers.arp, f, t, 0.6);
    }

    for (const n of this.melody[bar % this.melody.length].get(s) ?? []) {
      const f = midiToFreq(degreeToMidi(def.root + 12, def.scale, n.value));
      const dur = n.length * this.stepDur;
      // Small accent on the downbeat makes the loop feel less mechanical.
      const vel = s % this.perBeat === 0 ? 0.75 : 0.6;
      switch (def.melodyVoice) {
        case 'musicBox':
          inst.musicBox(kit, layers.melody, f * 2, t, vel);
          break;
        case 'bell':
          inst.bell(kit, layers.melody, f * 2, t, vel);
          break;
        case 'pluck':
          inst.pluck(kit, layers.melody, f, t, dur, vel);
          break;
        case 'flute':
          inst.flute(kit, layers.melody, f, t, dur, vel);
          break;
      }
    }

    if (this.hats.has(s)) inst.hat(kit, layers.perc, t, s % this.perBeat === 0 ? 0.6 : 0.4);
    if (this.drums.has(s)) inst.softDrum(kit, layers.perc, t, 1);
  }
}
