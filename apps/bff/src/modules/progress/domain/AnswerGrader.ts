import type { Exercise, ExerciseAnswer, LessonAnswer } from '@libras/contracts';

export interface ExerciseResult {
  exerciseId: string;
  correct: boolean;
}

// The switch has no default so a new exercise type fails to compile until it is graded here.
function gradeAnswer(exercise: Exercise, answer: ExerciseAnswer): boolean {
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

function groupByExercise(answers: readonly LessonAnswer[]): Map<string, ExerciseAnswer[]> {
  const grouped = new Map<string, ExerciseAnswer[]>();
  for (const { exerciseId, answer } of answers) {
    grouped.set(exerciseId, [...(grouped.get(exerciseId) ?? []), answer]);
  }
  return grouped;
}

// The server's grading is the official one: the app's is only for instant feedback.
// The request is not trusted, so a missing answer and a repeated one are both wrong (the
// second would let a learner try every option), and answers to other exercises are ignored.
export const AnswerGrader = {
  grade(exercises: readonly Exercise[], answers: readonly LessonAnswer[]): ExerciseResult[] {
    const answersByExercise = groupByExercise(answers);

    return exercises.map((exercise) => {
      const given = answersByExercise.get(exercise.id) ?? [];
      const [only] = given;
      const correct = given.length === 1 && only !== undefined && gradeAnswer(exercise, only);
      return { exerciseId: exercise.id, correct };
    });
  },
};
