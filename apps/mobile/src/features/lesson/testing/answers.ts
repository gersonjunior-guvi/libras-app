import type { Exercise, ExerciseAnswer } from '@libras/contracts';

// For tests: a right and a wrong answer for any exercise.
export function correctAnswer(exercise: Exercise): ExerciseAnswer {
  switch (exercise.type) {
    case 'sign_to_word':
    case 'word_to_sign':
    case 'dialogue_completion':
    case 'handshape':
      return { type: exercise.type, optionId: exercise.correctOptionId };
    case 'match_pairs':
      return {
        type: exercise.type,
        matches: exercise.pairs.map(({ id }) => ({ signId: id, wordId: id })),
      };
    case 'fingerspelling':
      return { type: exercise.type, optionIds: exercise.correctOptionIds };
  }
}

export function wrongAnswer({ type }: Exercise): ExerciseAnswer {
  switch (type) {
    case 'sign_to_word':
    case 'word_to_sign':
    case 'dialogue_completion':
    case 'handshape':
      return { type, optionId: 'wrong-option' };
    case 'match_pairs':
      return { type, matches: [{ signId: 'wrong-sign', wordId: 'wrong-word' }] };
    case 'fingerspelling':
      return { type, optionIds: ['wrong-option'] };
  }
}
