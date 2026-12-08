import { emptyPairing, shuffledWords, tapCard, type PairSide } from './pairing';

const tapAll = (...taps: [PairSide, string][]) =>
  taps.reduce((pairing, [side, id]) => tapCard(pairing, side, id), emptyPairing);

describe('tapCard', () => {
  it('links a sign and a word touched in either order', () => {
    expect(tapAll(['sign', 'a'], ['word', 'b'], ['word', 'a'], ['sign', 'b'])).toEqual({
      matches: [
        { signId: 'a', wordId: 'b' },
        { signId: 'b', wordId: 'a' },
      ],
      active: null,
    });
  });

  it('moves the choice to another card of the same side and drops it on a second touch', () => {
    expect(tapAll(['sign', 'a'], ['sign', 'b']).active).toEqual({ side: 'sign', id: 'b' });
    expect(tapAll(['sign', 'a'], ['sign', 'a'])).toEqual(emptyPairing);
  });

  it('undoes a link when one of its cards is touched', () => {
    expect(tapAll(['sign', 'a'], ['word', 'b'], ['word', 'b'])).toEqual(emptyPairing);
  });
});

describe('shuffledWords', () => {
  it('keeps every word', () => {
    expect(shuffledWords(['a', 'b', 'c', 'd']).sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('never leaves all the words beside their signs', () => {
    // Always picking the last index swaps each word with itself.
    expect(shuffledWords(['a', 'b', 'c'], () => 0.999)).toEqual(['b', 'c', 'a']);
  });
});
