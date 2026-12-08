import type { Exercise } from '@libras/contracts';

import type { PlannedExercise } from './alphabetUnit';

export interface LessonUpdate {
  removed: Exercise[];
  added: PlannedExercise[];
  // Every exercise of the lesson afterwards, in order.
  order: string[];
}

// What changes in a lesson that already has content. The CMS operators own it, so:
// - an exercise of the plan that is already there stays as it is, with any edit made to it;
// - only exercises that came from the seed (their id starts with the lesson's) are removed;
// - exercises created in the CMS stay, after the planned ones.
export function planLessonUpdate(
  lessonId: string,
  current: readonly Exercise[],
  planned: readonly PlannedExercise[],
): LessonUpdate {
  const plannedIds = new Set(planned.map(({ id }) => id));
  const currentIds = new Set(current.map(({ id }) => id));
  const outsidePlan = current.filter(({ id }) => !plannedIds.has(id));
  const fromSeed = ({ id }: Exercise) => id.startsWith(`${lessonId}:`);

  return {
    removed: outsidePlan.filter(fromSeed),
    added: planned.filter(({ id }) => !currentIds.has(id)),
    order: [
      ...planned.map(({ id }) => id),
      ...outsidePlan.filter((exercise) => !fromSeed(exercise)).map(({ id }) => id),
    ],
  };
}
