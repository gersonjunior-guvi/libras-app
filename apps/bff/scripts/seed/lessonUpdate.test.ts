import type { Exercise } from '@libras/contracts';
import { describe, expect, it } from 'vitest';

import type { PlannedExercise } from './alphabetUnit';
import { planLessonUpdate } from './lessonUpdate';

const exercise = (id: string): Exercise => ({
  id,
  type: 'sign_to_word',
  images: [{ url: 'https://x.test/a.webp', alt: 'Mão' }],
  options: [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
  ],
  correctOptionId: 'a',
});
const planned = (id: string): PlannedExercise => ({
  id,
  fields: { type: 'match_pairs', signIds: ['a', 'b'] },
});

describe('planLessonUpdate', () => {
  const plan = [planned('vogais:1'), planned('vogais:new')];

  it('removes only seeded exercises and keeps the ones created in the CMS at the end', () => {
    const current = ['exercise-cms', 'vogais:old', 'vogais:1'].map(exercise);
    const update = planLessonUpdate('vogais', current, plan);

    expect(update.removed.map(({ id }) => id)).toEqual(['vogais:old']);
    expect(update.added.map(({ id }) => id)).toEqual(['vogais:new']);
    expect(update.order).toEqual(['vogais:1', 'vogais:new', 'exercise-cms']);
  });

  it('changes nothing when it runs again', () => {
    const current = ['vogais:1', 'vogais:new', 'exercise-cms'].map(exercise);

    expect(planLessonUpdate('vogais', current, plan)).toEqual({
      removed: [],
      added: [],
      order: current.map(({ id }) => id),
    });
  });
});
