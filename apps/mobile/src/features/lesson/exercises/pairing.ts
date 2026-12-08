import type { AnswerOf } from './types';

export type PairSide = 'sign' | 'word';
export type Match = AnswerOf<'match_pairs'>['matches'][number];

export type Pairing = {
  matches: readonly Match[];
  /** The card waiting for its pair. */
  active: { side: PairSide; id: string } | null;
};

export const emptyPairing: Pairing = { matches: [], active: null };

const idOn = (match: Match, side: PairSide) => (side === 'sign' ? match.signId : match.wordId);

// A sign and a word can be touched in either order. Touching a linked card undoes its link, and
// touching another card of the same side moves the choice there.
export function tapCard({ matches, active }: Pairing, side: PairSide, id: string): Pairing {
  if (matches.some((match) => idOn(match, side) === id)) {
    return { matches: matches.filter((match) => idOn(match, side) !== id), active: null };
  }
  if (!active) return { matches, active: { side, id } };
  if (active.side === side) return { matches, active: active.id === id ? null : { side, id } };

  const match =
    side === 'sign' ? { signId: id, wordId: active.id } : { signId: active.id, wordId: id };
  return { matches: [...matches, match], active: null };
}

// A new order on every attempt. An order equal to the signs' would put each answer right
// beside its sign, so it is turned by one.
export function shuffledWords<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const words = [...items];
  for (let index = words.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [words[index], words[other]] = [words[other] as T, words[index] as T];
  }
  const unchanged = words.every((word, index) => word === items[index]);
  return unchanged ? [...words.slice(1), ...words.slice(0, 1)] : words;
}
