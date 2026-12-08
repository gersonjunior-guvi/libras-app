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

function ensureUniqueIds(
  items: readonly { id: string }[],
  field: 'options' | 'pairs',
  ctx: z.RefinementCtx,
): void {
  if (new Set(items.map((item) => item.id)).size === items.length) return;
  ctx.addIssue({ code: 'custom', path: [field], message: 'ids must be unique' });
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

const LabeledSign = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  images: SignImageSequence,
});

// The learner links each sign to its word. The signs appear in this order; the app shuffles
// the words every time, so redoing the lesson never repeats the same positions.
export const MatchPairsExercise = z
  .object({
    id: z.string().min(1),
    type: z.literal('match_pairs'),
    pairs: z.array(LabeledSign).min(2),
  })
  .superRefine((exercise, ctx) => ensureUniqueIds(exercise.pairs, 'pairs', ctx));
export type MatchPairsExercise = z.infer<typeof MatchPairsExercise>;

// The learner spells `word` by tapping one sign per letter (or digit). A sign can be used more
// than once, so "DEDO" needs a single D among the options.
export const FingerspellingExercise = z
  .object({
    id: z.string().min(1),
    type: z.literal('fingerspelling'),
    word: z.string().min(1),
    options: z.array(LabeledSign).min(2),
    correctOptionIds: z.array(z.string().min(1)).min(2),
  })
  .superRefine((exercise, ctx) => {
    ensureUniqueIds(exercise.options, 'options', ctx);
    const ids = new Set(exercise.options.map((option) => option.id));
    if (exercise.correctOptionIds.every((id) => ids.has(id))) return;
    ctx.addIssue({
      code: 'custom',
      path: ['correctOptionIds'],
      message: 'correctOptionIds must all match an option',
    });
  });
export type FingerspellingExercise = z.infer<typeof FingerspellingExercise>;

// Shows a sign and asks which of the options is made with the same handshape (J and I, for
// example, differ only in the movement). The labels of the options are revealed after checking.
export const HandshapeExercise = z
  .object({
    id: z.string().min(1),
    type: z.literal('handshape'),
    sign: LabeledSign,
    options: z.array(LabeledSign).min(2),
    correctOptionId: z.string().min(1),
  })
  .superRefine(ensureCorrectOptionExists);
export type HandshapeExercise = z.infer<typeof HandshapeExercise>;

export const Exercise = z.discriminatedUnion('type', [
  SignToWordExercise,
  WordToSignExercise,
  DialogueCompletionExercise,
  MatchPairsExercise,
  FingerspellingExercise,
  HandshapeExercise,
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

// Every link the learner made; both ids are ids of `pairs`.
export const MatchPairsAnswer = z.object({
  type: z.literal('match_pairs'),
  matches: z
    .array(z.object({ signId: z.string().min(1), wordId: z.string().min(1) }))
    .min(1)
    .max(20),
});
export type MatchPairsAnswer = z.infer<typeof MatchPairsAnswer>;

// The tapped signs, in order.
export const FingerspellingAnswer = z.object({
  type: z.literal('fingerspelling'),
  optionIds: z.array(z.string().min(1)).min(1).max(40),
});
export type FingerspellingAnswer = z.infer<typeof FingerspellingAnswer>;

export const HandshapeAnswer = z.object({
  type: z.literal('handshape'),
  optionId: z.string().min(1),
});
export type HandshapeAnswer = z.infer<typeof HandshapeAnswer>;

export const ExerciseAnswer = z.discriminatedUnion('type', [
  SignToWordAnswer,
  WordToSignAnswer,
  DialogueCompletionAnswer,
  MatchPairsAnswer,
  FingerspellingAnswer,
  HandshapeAnswer,
]);
export type ExerciseAnswer = z.infer<typeof ExerciseAnswer>;
