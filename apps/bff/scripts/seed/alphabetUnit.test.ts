import { SaveExerciseRequest } from '@libras/contracts';
import { describe, expect, it } from 'vitest';

import { shownSignIds } from '../../src/modules/authoring/domain/CmsExercise';
import { ALPHABET_LESSONS } from './alphabetUnit';

// The signs the learner has to know to answer.
function answeredSignIds(fields: SaveExerciseRequest): string[] {
  switch (fields.type) {
    case 'sign_to_word':
    case 'word_to_sign':
    case 'dialogue_completion':
      return [fields.correctSignId];
    case 'match_pairs':
      return fields.signIds;
    case 'fingerspelling':
      return fields.spelling;
    case 'handshape':
      return [fields.shownSignId, fields.correctSignId];
  }
}

describe.each(ALPHABET_LESSONS)('lesson $id', ({ signIds, exercises }) => {
  const types = exercises.map(({ fields }) => fields.type);

  it('holds exercises the CMS can edit', () => {
    for (const { fields } of exercises) {
      expect(SaveExerciseRequest.safeParse(fields).success).toBe(true);
    }
  });

  it('never repeats a type in a row nor uses one more than twice', () => {
    types.forEach((type, index) => expect(type).not.toBe(types[index + 1]));
    for (const type of new Set(types)) {
      expect(types.filter((other) => other === type).length).toBeLessThanOrEqual(2);
    }
  });

  it('asks every sign of the lesson in at least two different types', () => {
    for (const signId of signIds) {
      const askedIn = exercises
        .filter(({ fields }) => answeredSignIds(fields).includes(signId))
        .map(({ fields }) => fields.type);
      expect(new Set(askedIn).size, signId).toBeGreaterThanOrEqual(2);
    }
  });
});

it('only shows signs already taught, in this lesson or before', () => {
  const taught = new Set<string>();
  for (const { signIds, exercises } of ALPHABET_LESSONS) {
    signIds.forEach((id) => taught.add(id));
    const shown = exercises.flatMap(({ fields }) => shownSignIds(fields));
    expect(shown.filter((id) => !taught.has(id))).toEqual([]);
  }
});
