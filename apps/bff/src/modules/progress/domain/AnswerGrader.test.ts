import type { Exercise, LessonAnswer } from '@libras/contracts';
import { describe, expect, it } from 'vitest';

import { AnswerGrader } from './AnswerGrader';

const image = (name: string) => [{ url: `https://example.com/${name}.png`, alt: name }];

const signToWord: Exercise = {
  id: 'ex-sign',
  type: 'sign_to_word',
  images: image('bom-dia'),
  options: [
    { id: 'a', label: 'Bom dia' },
    { id: 'b', label: 'Boa noite' },
  ],
  correctOptionId: 'a',
};

const wordToSign: Exercise = {
  id: 'ex-word',
  type: 'word_to_sign',
  word: 'Obrigado',
  options: [
    { id: 'c', images: image('obrigado') },
    { id: 'd', images: image('desculpa') },
  ],
  correctOptionId: 'd',
};

const lesson = [signToWord, wordToSign];

const signAnswer = (exerciseId: string, optionId: string): LessonAnswer => ({
  exerciseId,
  answer: { type: 'sign_to_word', optionId },
});

const wordAnswer = (exerciseId: string, optionId: string): LessonAnswer => ({
  exerciseId,
  answer: { type: 'word_to_sign', optionId },
});

const correctnessOf = (answers: LessonAnswer[], exerciseId: string) =>
  AnswerGrader.grade(lesson, answers).find((result) => result.exerciseId === exerciseId)?.correct;

describe('AnswerGrader.grade', () => {
  it('grades sign_to_word by the chosen option', () => {
    expect(correctnessOf([signAnswer('ex-sign', 'a')], 'ex-sign')).toBe(true);
    expect(correctnessOf([signAnswer('ex-sign', 'b')], 'ex-sign')).toBe(false);
  });

  it('grades word_to_sign by the chosen option', () => {
    expect(correctnessOf([wordAnswer('ex-word', 'd')], 'ex-word')).toBe(true);
    expect(correctnessOf([wordAnswer('ex-word', 'c')], 'ex-word')).toBe(false);
  });

  it('marks an answer of another exercise type as incorrect', () => {
    expect(correctnessOf([wordAnswer('ex-sign', 'a')], 'ex-sign')).toBe(false);
  });

  it('marks an exercise without an answer as incorrect', () => {
    expect(correctnessOf([signAnswer('ex-sign', 'a')], 'ex-word')).toBe(false);
  });

  it('ignores an answer to an exercise that is not in the lesson', () => {
    const results = AnswerGrader.grade(lesson, [
      signAnswer('ex-sign', 'a'),
      signAnswer('ex-unknown', 'a'),
      wordAnswer('ex-word', 'd'),
    ]);

    expect(results).toEqual([
      { exerciseId: 'ex-sign', correct: true },
      { exerciseId: 'ex-word', correct: true },
    ]);
  });

  it('marks an exercise answered more than once as incorrect, even if one answer is right', () => {
    const answers = [signAnswer('ex-sign', 'b'), signAnswer('ex-sign', 'a')];

    expect(correctnessOf(answers, 'ex-sign')).toBe(false);
  });

  it('returns one result per lesson exercise, in lesson order', () => {
    const results = AnswerGrader.grade(lesson, [
      wordAnswer('ex-word', 'c'),
      signAnswer('ex-sign', 'a'),
    ]);

    expect(results).toEqual([
      { exerciseId: 'ex-sign', correct: true },
      { exerciseId: 'ex-word', correct: false },
    ]);
  });
});

describe('AnswerGrader.grade with composed answers', () => {
  const labeled = (id: string) => ({ id, label: id.toUpperCase(), images: image(id) });
  const pairs: Exercise = {
    id: 'ex-pairs',
    type: 'match_pairs',
    pairs: [labeled('a'), labeled('b')],
  };
  const spelling: Exercise = {
    id: 'ex-spell',
    type: 'fingerspelling',
    word: 'OVO',
    options: [labeled('v'), labeled('o')],
    correctOptionIds: ['o', 'v', 'o'],
  };
  const handshape: Exercise = {
    id: 'ex-hand',
    type: 'handshape',
    sign: labeled('j'),
    options: [labeled('i'), labeled('l')],
    correctOptionId: 'i',
  };
  const isCorrect = (exercise: Exercise, answer: LessonAnswer['answer']) =>
    AnswerGrader.grade([exercise], [{ exerciseId: exercise.id, answer }])[0]?.correct;
  const match = (...links: [string, string][]): LessonAnswer['answer'] => ({
    type: 'match_pairs',
    matches: links.map(([signId, wordId]) => ({ signId, wordId })),
  });

  it('needs every pair linked, in any order', () => {
    expect(isCorrect(pairs, match(['b', 'b'], ['a', 'a']))).toBe(true);
    expect(isCorrect(pairs, match(['a', 'b'], ['b', 'a']))).toBe(false);
    expect(isCorrect(pairs, match(['a', 'a']))).toBe(false);
  });

  it('does not accept every combination of links at once', () => {
    const everything = match(['a', 'a'], ['a', 'b'], ['b', 'a'], ['b', 'b']);

    expect(isCorrect(pairs, everything)).toBe(false);
  });

  it('needs the whole spelling in order', () => {
    const spell = (...optionIds: string[]): LessonAnswer['answer'] => ({
      type: 'fingerspelling',
      optionIds,
    });

    expect(isCorrect(spelling, spell('o', 'v', 'o'))).toBe(true);
    expect(isCorrect(spelling, spell('v', 'o', 'o'))).toBe(false);
    expect(isCorrect(spelling, spell('o', 'v'))).toBe(false);
    expect(isCorrect(spelling, spell('o', 'v', 'o', 'v'))).toBe(false);
  });

  it('grades handshape by the chosen option', () => {
    expect(isCorrect(handshape, { type: 'handshape', optionId: 'i' })).toBe(true);
    expect(isCorrect(handshape, { type: 'handshape', optionId: 'l' })).toBe(false);
  });
});
