import type { Exercise, ExerciseAnswer } from '@libras/contracts';

// Only for instant feedback: the BFF re-grades every answer and its result is the official one.
// The switch has no default so a new exercise type fails to compile until it is graded here.
export function gradeAnswer(exercise: Exercise, answer: ExerciseAnswer): boolean {
  switch (exercise.type) {
    case 'sign_to_word':
    case 'word_to_sign':
    case 'dialogue_completion':
    case 'handshape':
      return answer.type === exercise.type && answer.optionId === exercise.correctOptionId;
    case 'match_pairs':
      // As many links as pairs, so no pair can be tried with more than one word.
      return (
        answer.type === exercise.type &&
        answer.matches.length === exercise.pairs.length &&
        exercise.pairs.every(({ id }) =>
          answer.matches.some((match) => match.signId === id && match.wordId === id),
        )
      );
    case 'fingerspelling':
      return (
        answer.type === exercise.type &&
        answer.optionIds.length === exercise.correctOptionIds.length &&
        exercise.correctOptionIds.every((id, index) => answer.optionIds[index] === id)
      );
  }
}
