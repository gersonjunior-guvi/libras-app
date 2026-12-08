import { z } from 'zod';

import { SignImageSequence } from './signImage';

interface WithOptions {
  options: { id: string }[];
  correctOptionId: string;
}

function ensureCorrectOptionExists(exercise: WithOptions, ctx: z.RefinementCtx): void {
  if (exercise.options.some((option) => option.id === exercise.correctOptionId)) return;

  ctx.addIssue({
    code: 'custom',
    path: ['correctOptionId'],
    message: 'correctOptionId must match one of the options',
  });
}

// correctOptionId is sent to the app for instant local feedback; the BFF always re-grades.
export const SignToWordExercise = z
  .object({
    id: z.string().min(1),
    type: z.literal('sign_to_word'),
    images: SignImageSequence,
    options: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })).min(2),
    correctOptionId: z.string().min(1),
  })
  .superRefine(ensureCorrectOptionExists);
export type SignToWordExercise = z.infer<typeof SignToWordExercise>;

export const WordToSignExercise = z
  .object({
    id: z.string().min(1),
    type: z.literal('word_to_sign'),
    word: z.string().min(1),
    options: z.array(z.object({ id: z.string().min(1), images: SignImageSequence })).min(2),
    correctOptionId: z.string().min(1),
  })
  .superRefine(ensureCorrectOptionExists);
export type WordToSignExercise = z.infer<typeof WordToSignExercise>;

// A situation ("Você esbarrou em alguém...") and the sign that answers it. The options are
// signs, as in word_to_sign, but the prompt never names the answer.
export const DialogueCompletionExercise = z
  .object({
    id: z.string().min(1),
    type: z.literal('dialogue_completion'),
    prompt: z.string().min(1),
    options: z.array(z.object({ id: z.string().min(1), images: SignImageSequence })).min(2),
    correctOptionId: z.string().min(1),
  })
  .superRefine(ensureCorrectOptionExists);
export type DialogueCompletionExercise = z.infer<typeof DialogueCompletionExercise>;

export const Exercise = z.discriminatedUnion('type', [
  SignToWordExercise,
  WordToSignExercise,
  DialogueCompletionExercise,
]);
export type Exercise = z.infer<typeof Exercise>;

export type ExerciseType = Exercise['type'];

// What the learner chose. Graded locally for instant feedback and again by the BFF.
export const SignToWordAnswer = z.object({
  type: z.literal('sign_to_word'),
  optionId: z.string().min(1),
});
export type SignToWordAnswer = z.infer<typeof SignToWordAnswer>;

export const WordToSignAnswer = z.object({
  type: z.literal('word_to_sign'),
  optionId: z.string().min(1),
});
export type WordToSignAnswer = z.infer<typeof WordToSignAnswer>;

export const DialogueCompletionAnswer = z.object({
  type: z.literal('dialogue_completion'),
  optionId: z.string().min(1),
});
export type DialogueCompletionAnswer = z.infer<typeof DialogueCompletionAnswer>;

export const ExerciseAnswer = z.discriminatedUnion('type', [
  SignToWordAnswer,
  WordToSignAnswer,
  DialogueCompletionAnswer,
]);
export type ExerciseAnswer = z.infer<typeof ExerciseAnswer>;
