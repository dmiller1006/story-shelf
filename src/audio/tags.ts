// The one word list that describes both music and pages. A page plays the music whose words fit best.
export const TAG_GROUPS = {
  Feeling: ['gentle', 'cozy', 'happy', 'silly', 'proud', 'curious', 'sad', 'spooky', 'danger', 'sleepy'],
  Movement: ['still', 'strolling', 'bouncy', 'tiptoe', 'scurrying', 'running', 'marching', 'floating'],
  Scene: ['morning', 'night', 'watery', 'farmyard', 'grand'],
} as const;

export type Tag = (typeof TAG_GROUPS)[keyof typeof TAG_GROUPS][number];

export const TAGS: readonly Tag[] = Object.values(TAG_GROUPS).flat();

export function isTag(value: unknown): value is Tag {
  return TAGS.includes(value as Tag);
}
