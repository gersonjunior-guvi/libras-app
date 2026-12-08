import { describe, expect, it } from 'vitest';

import { Exercise, ExerciseAnswer } from './exercises';

const image = (name: string) => ({
  url: `https://cdn.example/${name}.png`,
  alt: `Sinal de ${name}`,
});

const signToWord = {
  id: 'ex-1',
  type: 'sign_to_word',
  images: [image('casa-1'), image('casa-2')],
  options: [
    { id: 'a', label: 'Casa' },
    { id: 'b', label: 'Escola' },
  ],
  correctOptionId: 'a',
};

const wordToSign = {
  id: 'ex-2',
  type: 'word_to_sign',
  word: 'Obrigado',
  options: [
    { id: 'a', images: [image('obrigado')] },
    { id: 'b', images: [image('desculpa')] },
  ],
  correctOptionId: 'b',
};

const labeled = (id: string, label: string) => ({ id, label, images: [image(id)] });

const matchPairs = {
  id: 'ex-3',
  type: 'match_pairs',
  pairs: [labeled('a', 'A'), labeled('b', 'B')],
};

const fingerspelling = {
  id: 'ex-4',
  type: 'fingerspelling',
  word: 'OVO',
  options: [labeled('v', 'V'), labeled('o', 'O')],
  correctOptionIds: ['o', 'v', 'o'],
};

const handshape = {
  id: 'ex-5',
  type: 'handshape',
  sign: labeled('j', 'J'),
  options: [labeled('i', 'I'), labeled('l', 'L')],
  correctOptionId: 'i',
};

describe('Exercise', () => {
  it.each([matchPairs, fingerspelling, handshape])('accepts a valid $type exercise', (exercise) => {
    expect(Exercise.parse(exercise)).toEqual(exercise);
  });

  it('rejects pairs with a repeated id', () => {
    const pairs = [labeled('a', 'A'), labeled('a', 'B')];
    expect(Exercise.safeParse({ ...matchPairs, pairs }).success).toBe(false);
  });

  it('rejects a spelling that needs a sign outside the options', () => {
    const result = Exercise.safeParse({ ...fingerspelling, correctOptionIds: ['o', 'z'] });

    expect(result.error?.issues[0]?.path).toEqual(['correctOptionIds']);
  });

  it('rejects a handshape answer that is not among the options', () => {
    expect(Exercise.safeParse({ ...handshape, correctOptionId: 'j' }).success).toBe(false);
  });

  it('accepts a valid sign_to_word exercise', () => {
    expect(Exercise.parse(signToWord)).toEqual(signToWord);
  });

  it('accepts a valid word_to_sign exercise', () => {
    expect(Exercise.parse(wordToSign)).toEqual(wordToSign);
  });

  it('rejects an unknown exercise type', () => {
    expect(Exercise.safeParse({ ...signToWord, type: 'video_quiz' }).success).toBe(false);
  });

  it('rejects a correctOptionId that is not among the options', () => {
    const result = Exercise.safeParse({ ...wordToSign, correctOptionId: 'z' });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['correctOptionId']);
  });

  it('rejects an image without alt text', () => {
    const result = Exercise.safeParse({
      ...signToWord,
      images: [{ url: 'https://cdn.example/x.png', alt: '' }],
    });

    expect(result.success).toBe(false);
  });

  it('rejects an empty image sequence', () => {
    expect(Exercise.safeParse({ ...signToWord, images: [] }).success).toBe(false);
  });

  it('rejects fewer than two options', () => {
    expect(Exercise.safeParse({ ...signToWord, options: [signToWord.options[0]] }).success).toBe(
      false,
    );
  });
});

describe('ExerciseAnswer', () => {
  it('accepts an answer for a known exercise type', () => {
    const answer = { type: 'sign_to_word', optionId: 'a' };

    expect(ExerciseAnswer.parse(answer)).toEqual(answer);
  });

  it('rejects an answer for an unknown exercise type', () => {
    expect(ExerciseAnswer.safeParse({ type: 'video_quiz', optionId: 'a' }).success).toBe(false);
  });

  it('rejects an answer without an option', () => {
    expect(ExerciseAnswer.safeParse({ type: 'word_to_sign', optionId: '' }).success).toBe(false);
  });
});
