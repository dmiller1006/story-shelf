import type { Mood } from '../audio/moods';
import type { Sfx, Sting } from '../audio/sfx';
import type { Tag } from '../audio/tags';

export interface Page {
  /** File name inside the book's folder in public/books/<id>/. */
  image: string;
  /** Short description of the picture for screen readers (and later, read-aloud). */
  alt: string;
  /** Paragraphs. A "\n" inside a paragraph is a line break. */
  text: string[];
  /** Overall mood. Picks the music when no tagged music fits, and sets how fast the music changes. */
  mood: Mood;
  /** Words that describe the music this page needs. The music whose tags fit best plays. */
  tags: Tag[];
  /** A specific recording for this page (an id from src/audio/tracks.json). Otherwise the tags decide. */
  track?: string;
  /** Sound when the picture is tapped. Defaults to a chime. */
  sfx?: Sfx;
  /** Short musical hit when the page is first reached. */
  sting?: Sting;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  year: number;
  cover: string;
  /** Description of the cover picture. */
  coverAlt: string;
  /** Background color for the cover tile. */
  coverColor: string;
  coverMood: Mood;
  coverTags?: Tag[];
  credit: string;
  pages: Page[];
}
