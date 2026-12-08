import type { SaveExerciseRequest } from '@libras/contracts';

import { err, type Result } from '../../../shared/domain/Result';
import { ambiguousOptions, shownSignIds } from '../domain/CmsExercise';
import type { CmsSign, CmsSignRepository } from '../domain/CmsSignRepository';
import { findCmsSigns } from './findCmsSigns';

// The signs an exercise will show, checked: all exist and the labels of
// the options differ.
export async function signsOfExercise(
  signs: CmsSignRepository,
  fields: SaveExerciseRequest,
): Promise<Result<Map<string, CmsSign>>> {
  const found = await findCmsSigns(signs, shownSignIds(fields));
  if (!found.ok) return found;

  const ambiguous = ambiguousOptions(fields.signIds.flatMap((id) => found.value.get(id) ?? []));
  return ambiguous ? err(ambiguous) : found;
}
