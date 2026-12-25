import type { MoodDef } from './moods';

/** A piece written for Story Shelf, played live by the built-in instruments. Same note patterns as moods.ts. */
export interface Piece extends MoodDef {
  id: string;
  title: string;
}

// Levels are set so each piece plays about as loud as the recordings (-21 to -23 LUFS).
// In 6/8 and 3/4 a bar has 6 steps, each an eighth note. In 4/4 it has 16.
// Melody numbers are scale steps above the key note, chosen so strong beats sit on the bar's chord.
export const PIECES: Piece[] = [
  {
    // Nutkin's cheeky rhyme as a jig. The tune follows the words "Riddle me, riddle me, rot-tot-tote".
    id: 'riddle-me-ree',
    title: 'Riddle Me Ree',
    label: 'Riddle Me Ree',
    bpm: 104,
    steps: 6,
    stepsPerBeat: 3,
    root: 50,
    scale: 'mixolydian',
    chords: [0, 0, 6, 0, 0, 3, 6, 0, 3, 0, 3, 4, 0, 3, 6, 0],
    melody: [
      '4 3 2 4 3 2', '4 . 4 7 - .', '6 5 4 6 5 4', '4 . 2 0 - .',
      '0 1 2 0 1 2', '3 . 5 7 - 5', '6 5 3 1 2 3', '0 - . 0 - .',
      '7 . 5 3 . 5', '4 5 4 2 - .', '7 . 5 3 . 5', '8 7 6 4 - .',
      '4 3 2 4 3 2', '5 4 3 5 - 7', '6 . 3 1 2 3', '0 - . 7 - .',
    ],
    melodyVoice: 'pluck',
    bass: '0 . . 2 . .',
    bassVoice: 'pizz',
    hat: '. . x . . x',
    pad: false,
    levels: { pad: 0, bass: 0.595, arp: 0, melody: 0.468, perc: 0.17 },
    fadeIn: 0.8,
  },
  {
    // Rafts paddling over the lake: a slow rocking boat song.
    id: 'owl-island',
    title: 'Rafts to Owl Island',
    label: 'Rafts to Owl Island',
    bpm: 50,
    steps: 6,
    stepsPerBeat: 3,
    root: 55,
    scale: 'major',
    chords: [0, 0, 3, 0, 5, 3, 1, 4, 0, 2, 3, 0, 3, 4, 0, 0],
    melody: [
      '4 - - 2 - 4', '7 - - 4 - -', '5 - - 3 - 5', '4 - - - - -',
      '7 - - 5 - 7', '7 - 6 5 - 3', '3 - - 5 - 3', '1 - - 4 - -',
      '4 - - 2 - 4', '6 - - 4 - 6', '7 - - 5 - 3', '4 - - 2 - -',
      '3 - 4 5 - 3', '4 - 5 6 - 4', '7 - - - - -', '. . . . . .',
    ],
    melodyVoice: 'flute',
    bass: '0 - - 2 - -',
    bassVoice: 'soft',
    arp: '0 1 2 3 2 1',
    pad: true,
    levels: { pad: 0.085, bass: 0.188, arp: 0.094, melody: 0.103, perc: 0 },
    fadeIn: 1.5,
  },
  {
    // The owl who says nothing at all. Slow, low, and a little too calm.
    id: 'old-brown',
    title: 'Old Brown',
    label: 'Old Brown',
    bpm: 60,
    root: 45,
    scale: 'harmonicMinor',
    chords: [0, 0, 3, 0, 5, 3, 4, 0],
    melody: [
      '0 - - - - - 2 - 4 - - - - - - -', '4 - 3 - 2 - 1 - 0 - - - . . . .',
      '3 - - - - - 5 - 7 - - - - - - -', '4 - - - - - - - . . . . . . . .',
      '7 - - - - - 5 - 9 - - - 7 - - -', '5 - - - 3 - - - 5 - 4 - 3 - - -',
      '4 - - - 6 - - - 8 - - - 6 - - -', '7 - - - - - - - - - - - . . . .',
    ],
    melodyVoice: 'flute',
    bass: '0 . . . . . . . 2 . . . . . . .',
    bassVoice: 'pizz',
    drum: 'x . . . . . . . . . . . . . . .',
    pad: true,
    levels: { pad: 0.12, bass: 0.322, arp: 0, melody: 0.12, perc: 0.138 },
    fadeIn: 1.5,
  },
  {
    // Two mice in a doll's house, very busy.
    id: 'hunca-muncas-broom',
    title: "Hunca Munca's Broom",
    label: "Hunca Munca's Broom",
    bpm: 126,
    root: 53,
    scale: 'major',
    chords: [0, 0, 4, 0, 0, 3, 4, 0, 5, 5, 2, 2, 3, 0, 4, 0],
    melody: [
      '0 . 2 3 4 . 2 . 4 . 2 3 4 . . .', '7 . 6 5 4 . 2 . 0 . 2 . 4 . . .',
      '6 . 5 4 3 . 1 . 4 . 3 . 1 . . .', '2 . 4 . 0 . . . 0 . 2 . 4 . . .',
      '0 . 2 3 4 . 2 . 4 . 2 3 4 . . .', '5 . 4 3 5 . 7 . 5 . 3 . 5 . . .',
      '6 . 8 . 6 . 4 . 3 . 4 . 1 . . .', '0 . . . 2 . . . 0 - - . . . . .',
      '7 . 7 . 5 . . . 7 . 8 . 9 . . .', '9 . 8 7 5 . . . 7 . 5 . 7 . . .',
      '6 . 6 . 4 . . . 6 . 5 . 4 . . .', '4 . 5 . 6 . . . 4 . 2 . 4 . . .',
      '5 . 3 . 5 . 7 . 7 . 8 . 5 . . .', '4 . 2 . 4 . 7 . 4 . 2 . 4 . . .',
      '6 . 5 4 3 . 1 . 4 . 5 . 6 . . .', '7 . 4 . 2 . 4 . 0 - - . . . . .',
    ],
    melodyVoice: 'pluck',
    bass: '0 . . . 2 . . . 0 . . . 2 . . .',
    bassVoice: 'pizz',
    hat: 'x . x x x . x x x . x x x . x .',
    pad: false,
    levels: { pad: 0, bass: 0.65, arp: 0, melody: 0.5, perc: 0.18 },
    fadeIn: 0.8,
  },
  {
    // "Pit pat paddle pat! pit pat waddle pat!" Three ducks marching one behind the other.
    id: 'pit-pat-paddle-pat',
    title: 'Pit Pat Paddle Pat',
    label: 'Pit Pat Paddle Pat',
    bpm: 100,
    root: 46,
    scale: 'major',
    chords: [0, 0, 4, 4, 4, 4, 0, 0, 0, 0, 3, 3, 0, 4, 0, 0],
    melody: [
      '4 . . . 4 . . . 5 . 4 . 2 . . .', '2 . . . 4 . . . 3 . 2 . 0 . . .',
      '4 . . . 4 . . . 6 . 5 . 4 . . .', '4 . . . 6 . . . 4 . 3 . 1 . . .',
      '4 . . . 4 . . . 5 . 4 . 3 . . .', '1 . . . 3 . . . 4 . 5 . 6 . . .',
      '7 . . . 4 . . . 5 . 4 . 2 . . .', '0 . . . 2 . . . 0 . . . . . . .',
      '7 . . . 7 . . . 8 . 7 . 4 . . .', '7 . . . 4 . . . 2 . 3 . 4 . . .',
      '5 . . . 5 . . . 7 . 5 . 3 . . .', '5 . . . 3 . . . 5 . 6 . 7 . . .',
      '4 . . . 4 . . . 5 . 4 . 2 . . .', '1 . . . 3 . . . 4 . 3 . 1 . . .',
      '0 . . . 4 . . . 2 . 1 . 0 . . .', '0 . . . 4 . . . 0 . . . . . . .',
    ],
    melodyVoice: 'pluck',
    bass: '0 . . . 2 . . . 0 . . . 2 . . .',
    bassVoice: 'pizz',
    hat: '. . . . x . . . . . . . x . x .',
    drum: 'x . . . . . . . x . . . . . . .',
    pad: true,
    levels: { pad: 0.14, bass: 0.6, arp: 0, melody: 0.55, perc: 0.22 },
    fadeIn: 0.8,
  },
  {
    // A lullaby waltz on the music box.
    id: 'candle-out',
    title: 'Candle Out',
    label: 'Candle Out',
    bpm: 72,
    steps: 6,
    stepsPerBeat: 2,
    root: 50,
    scale: 'major',
    chords: [0, 5, 3, 4, 0, 5, 1, 4, 3, 2, 1, 0, 3, 4, 0, 0],
    melody: [
      '4 - - - 2 -', '2 - - - 0 -', '3 - - - 5 -', '4 - - - - -',
      '7 - - - 4 -', '5 - - - 2 -', '3 - 2 - 1 -', '1 - - - - -',
      '5 - - - 7 -', '6 - - - 4 -', '5 - - - 3 -', '4 - - - 2 -',
      '3 - 4 - 5 -', '4 - 2 - 1 -', '0 - - - - -', '. . . . . .',
    ],
    melodyVoice: 'musicBox',
    bass: '0 - - - - -',
    bassVoice: 'soft',
    arp: '. . 1 . 2 .',
    pad: true,
    levels: { pad: 0.094, bass: 0.234, arp: 0.083, melody: 0.26, perc: 0 },
    fadeIn: 2,
  },
];

export function findPiece(id: string): Piece | undefined {
  return PIECES.find((p) => p.id === id);
}
