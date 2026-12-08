import {
  Exercise,
  type AdminExercise,
  type AdminExerciseType,
  type SaveExerciseRequest,
  type SignImageSequence,
} from '@libras/contracts';

import { DomainError } from '../../../shared/domain/DomainError';
import type { CmsSign } from './CmsSignRepository';

// Fails to compile if the CMS edits a type the app does not know.
type KnownTypes = AdminExerciseType extends Exercise['type'] ? true : never;
export const cmsTypesAreKnown: KnownTypes = true;

// The images of a sign as an exercise carries them. A sign with movement says which frame
// each picture is, for screen readers.
export function imagesOf(sign: CmsSign): SignImageSequence {
  const frames = sign.imageUrls.length;
  return sign.imageUrls.map((url, index) => ({
    url,
    alt: frames > 1 ? `${sign.alt} (imagem ${index + 1} de ${frames})` : sign.alt,
  }));
}

const idsOf = (items: readonly { id: string }[]) => items.map((item) => item.id);

// Option ids are the ids of the signs they show (as in the seed), so the payload alone
// says which signs an exercise uses.
export function exerciseFields(exercise: Exercise): AdminExercise {
  const base = { id: exercise.id, payload: exercise };

  switch (exercise.type) {
    case 'sign_to_word':
    case 'word_to_sign':
      return {
        ...base,
        type: exercise.type,
        signIds: idsOf(exercise.options),
        correctSignId: exercise.correctOptionId,
      };
    case 'dialogue_completion':
      return {
        ...base,
        type: exercise.type,
        prompt: exercise.prompt,
        signIds: idsOf(exercise.options),
        correctSignId: exercise.correctOptionId,
      };
    case 'match_pairs':
      return { ...base, type: exercise.type, signIds: idsOf(exercise.pairs) };
    case 'fingerspelling':
      return {
        ...base,
        type: exercise.type,
        signIds: idsOf(exercise.options),
        spelling: exercise.correctOptionIds,
      };
    case 'handshape':
      return {
        ...base,
        type: exercise.type,
        shownSignId: exercise.sign.id,
        signIds: idsOf(exercise.options),
        correctSignId: exercise.correctOptionId,
      };
  }
}

// Every sign the exercise shows: the options and, in handshape, the sign it asks about.
export function shownSignIds(fields: SaveExerciseRequest): string[] {
  return fields.type === 'handshape' ? [fields.shownSignId, ...fields.signIds] : fields.signIds;
}

const labeledSign = (sign: CmsSign) => ({
  id: sign.id,
  label: sign.label,
  images: imagesOf(sign),
});

// The exercise the app receives, with its own copy of the label and the images of each
// sign. `signs` has every sign of `shownSignIds(fields)`.
export function buildExercise(
  id: string,
  fields: SaveExerciseRequest,
  signs: ReadonlyMap<string, CmsSign>,
): Exercise {
  const signOf = (signId: string): CmsSign => {
    const sign = signs.get(signId);
    if (!sign) throw new Error(`Sign ${signId} missing while building exercise ${id}`);
    return sign;
  };
  const options = fields.signIds.map(signOf);

  switch (fields.type) {
    case 'sign_to_word':
      return Exercise.parse({
        id,
        type: fields.type,
        images: imagesOf(signOf(fields.correctSignId)),
        options: options.map((sign) => ({ id: sign.id, label: sign.label })),
        correctOptionId: fields.correctSignId,
      });
    case 'word_to_sign':
      return Exercise.parse({
        id,
        type: fields.type,
        word: signOf(fields.correctSignId).label,
        options: options.map((sign) => ({ id: sign.id, images: imagesOf(sign) })),
        correctOptionId: fields.correctSignId,
      });
    case 'dialogue_completion':
      return Exercise.parse({
        id,
        type: fields.type,
        prompt: fields.prompt,
        options: options.map((sign) => ({ id: sign.id, images: imagesOf(sign) })),
        correctOptionId: fields.correctSignId,
      });
    case 'match_pairs':
      return Exercise.parse({ id, type: fields.type, pairs: options.map(labeledSign) });
    case 'fingerspelling':
      return Exercise.parse({
        id,
        type: fields.type,
        word: fields.spelling.map((signId) => signOf(signId).label).join(''),
        options: options.map(labeledSign),
        correctOptionIds: fields.spelling,
      });
    case 'handshape':
      return Exercise.parse({
        id,
        type: fields.type,
        sign: labeledSign(signOf(fields.shownSignId)),
        options: options.map(labeledSign),
        correctOptionId: fields.correctSignId,
      });
  }
}

// The exercise with its copy of `sign` brought up to date, after the sign was edited.
export function withSign(exercise: Exercise, sign: CmsSign): Exercise {
  const updated = (item: ReturnType<typeof labeledSign>) =>
    item.id === sign.id ? labeledSign(sign) : item;

  switch (exercise.type) {
    case 'sign_to_word':
      return Exercise.parse({
        ...exercise,
        images: exercise.correctOptionId === sign.id ? imagesOf(sign) : exercise.images,
        options: exercise.options.map((option) =>
          option.id === sign.id ? { ...option, label: sign.label } : option,
        ),
      });
    case 'word_to_sign':
      return Exercise.parse({
        ...exercise,
        word: exercise.correctOptionId === sign.id ? sign.label : exercise.word,
        options: exercise.options.map((option) =>
          option.id === sign.id ? { ...option, images: imagesOf(sign) } : option,
        ),
      });
    case 'dialogue_completion':
      // The prompt never names a sign, so only the images change.
      return Exercise.parse({
        ...exercise,
        options: exercise.options.map((option) =>
          option.id === sign.id ? { ...option, images: imagesOf(sign) } : option,
        ),
      });
    case 'match_pairs':
      return Exercise.parse({ ...exercise, pairs: exercise.pairs.map(updated) });
    case 'fingerspelling': {
      const options = exercise.options.map(updated);
      const labels = new Map(options.map((option) => [option.id, option.label]));
      return Exercise.parse({
        ...exercise,
        word: exercise.correctOptionIds.map((id) => labels.get(id)).join(''),
        options,
      });
    }
    case 'handshape':
      return Exercise.parse({
        ...exercise,
        sign: updated(exercise.sign),
        options: exercise.options.map(updated),
      });
  }
}

// Two options with the same label cannot be told apart: in sign_to_word the learner reads
// two equal answers, in the other types the word would fit two signs.
export function ambiguousOptions(signs: readonly CmsSign[]): DomainError | null {
  const labels = signs.map((sign) => sign.label.toLocaleLowerCase('pt-BR'));
  if (new Set(labels).size === labels.length) return null;
  return new DomainError('AMBIGUOUS_OPTIONS', 'Two options have the same label');
}

export const exerciseNotFound = (id: string) =>
  new DomainError('EXERCISE_NOT_FOUND', `Exercise ${id} not found`);

export const lessonNotFound = (id: string) =>
  new DomainError('LESSON_NOT_FOUND', `Lesson ${id} not found`);

export interface CmsLessonExercises {
  lesson: { id: string; title: string };
  exercises: Exercise[];
}

export interface CmsExerciseRepository {
  // The lesson and its exercises in order. Null when the lesson does not exist.
  listByLesson(lessonId: string): Promise<CmsLessonExercises | null>;
  // Adds the exercise at the end of the lesson, with the signs it shows. False when the
  // lesson does not exist.
  create(lessonId: string, exercise: Exercise): Promise<boolean>;
  // Replaces the payload (and type) and the signs it shows. False when it does not exist.
  update(exercise: Exercise): Promise<boolean>;
  // False when it does not exist.
  delete(id: string): Promise<boolean>;
  // Positions 1..n in the order of `ids`, which are exactly the exercises of the lesson.
  reorder(lessonId: string, ids: readonly string[]): Promise<void>;
}
