import { z } from 'zod';

import { Exercise } from './exercises';
import { StudyPage } from './study';

// CMS content routes (/v1/admin/*). They edit the content the app reads, so a change to
// something visible reaches learners at once. Trails, units, lessons and studies are created
// hidden and shown with PUT .../visibility. In the interface a unit is a "módulo".

const ContentId = z.string().min(1).max(80);

// Title of a trail, unit or lesson.
export const ContentTitle = z.string().trim().min(1).max(80);

// Whether learners see the item. Content created in the CMS starts hidden. A visible lesson
// still stays out of the app while it has no exercises, and anything inside a hidden trail or
// unit is hidden with it.
const Visible = z.boolean();

// PUT /v1/admin/{trails,units,lessons,studies}/:id/visibility
export const SetVisibilityRequest = z.object({ visible: Visible });
export type SetVisibilityRequest = z.infer<typeof SetVisibilityRequest>;

export const AdminLesson = z.object({
  id: ContentId,
  title: ContentTitle,
  visible: Visible,
  exerciseCount: z.number().int().nonnegative(),
});
export type AdminLesson = z.infer<typeof AdminLesson>;

export const AdminUnit = z.object({
  id: ContentId,
  title: ContentTitle,
  visible: Visible,
  lessons: z.array(AdminLesson),
});
export type AdminUnit = z.infer<typeof AdminUnit>;

export const AdminTrail = z.object({
  id: ContentId,
  title: ContentTitle,
  visible: Visible,
  units: z.array(AdminUnit),
});
export type AdminTrail = z.infer<typeof AdminTrail>;

// GET /v1/admin/trails — every trail, hidden ones too, with its units and lessons in order.
export const AdminTrailsResponse = z.object({ trails: z.array(AdminTrail) });
export type AdminTrailsResponse = z.infer<typeof AdminTrailsResponse>;

// POST to create a trail, unit or lesson (added at the end) and PATCH to rename one.
export const SaveTitleRequest = z.object({ title: ContentTitle });
export type SaveTitleRequest = z.infer<typeof SaveTitleRequest>;

// 201 of every POST that creates content.
export const CreatedResponse = z.object({ id: ContentId });
export type CreatedResponse = z.infer<typeof CreatedResponse>;

// PUT .../order — the new order of all the items of one list. Anything other than exactly
// the current items is refused with 422 INVALID_ORDER.
export const ReorderRequest = z.object({
  ids: z
    .array(ContentId)
    .min(1)
    .max(500)
    .refine((ids) => new Set(ids).size === ids.length, { message: 'Repeated id' }),
});
export type ReorderRequest = z.infer<typeof ReorderRequest>;

// Signs

// The `signs` bucket accepts only these types, up to 1 MB per file.
export const SignImageContentType = z.enum(['image/webp', 'image/png', 'image/jpeg']);
export type SignImageContentType = z.infer<typeof SignImageContentType>;
export const SIGN_IMAGE_MAX_BYTES = 1024 * 1024;
export const SIGN_MAX_IMAGES = 8;

const SignFields = {
  label: z.string().trim().min(1).max(40),
  // In order: a sign with movement has one image per frame.
  imageUrls: z.array(z.string().min(1)).min(1).max(SIGN_MAX_IMAGES),
  // Read by screen readers. Describes the hand, never the answer of an exercise.
  alt: z.string().trim().min(1).max(200),
  // Visible text on how to perform the sign; null while nobody has written it.
  description: z.string().trim().min(1).max(500).nullable(),
};

export const AdminSign = z.object({
  id: ContentId,
  ...SignFields,
  // Exercises and studies that show the sign. A sign in use cannot be deleted.
  exerciseCount: z.number().int().nonnegative(),
  studyCount: z.number().int().nonnegative(),
});
export type AdminSign = z.infer<typeof AdminSign>;

// GET /v1/admin/signs — every sign, by label.
export const AdminSignsResponse = z.object({ signs: z.array(AdminSign) });
export type AdminSignsResponse = z.infer<typeof AdminSignsResponse>;

// POST /v1/admin/signs creates; PUT /v1/admin/signs/:signId replaces every field.
export const SaveSignRequest = z.object(SignFields);
export type SaveSignRequest = z.infer<typeof SaveSignRequest>;

// POST /v1/admin/signs/uploads — where to send one image. The CMS sends the file with
// `PUT uploadUrl` (header content-type) and then saves `imageUrl` in the sign. The URL is
// single-use and short-lived, and every upload gets a new path.
export const CreateSignImageUploadRequest = z.object({ contentType: SignImageContentType });
export type CreateSignImageUploadRequest = z.infer<typeof CreateSignImageUploadRequest>;

export const SignImageUploadResponse = z.object({
  uploadUrl: z.url(),
  imageUrl: z.url(),
});
export type SignImageUploadResponse = z.infer<typeof SignImageUploadResponse>;

// Exercises

// The exercise types the CMS edits. All of them are built by choosing registered signs.
export const AdminExerciseType = z.enum([
  'sign_to_word',
  'word_to_sign',
  'dialogue_completion',
  'match_pairs',
  'fingerspelling',
  'handshape',
]);
export type AdminExerciseType = z.infer<typeof AdminExerciseType>;

// What fits on the app's screen: a 2 × 2 grid, four rows of pairs, or a keyboard of six signs.
export const EXERCISE_MIN_OPTIONS = 2;
export const EXERCISE_MAX_OPTIONS = 4;
export const EXERCISE_PROMPT_MAX_LENGTH = 200;
export const FINGERSPELLING_MAX_OPTIONS = 6;
export const FINGERSPELLING_MIN_LETTERS = 2;
export const FINGERSPELLING_MAX_LETTERS = 8;

// Signs shown as the options, in the order the learner sees them.
const optionSignIds = (max: number) =>
  z
    .array(ContentId)
    .min(EXERCISE_MIN_OPTIONS)
    .max(max)
    .refine((ids) => new Set(ids).size === ids.length, { message: 'Repeated sign' });

const ChoiceFields = {
  signIds: optionSignIds(EXERCISE_MAX_OPTIONS),
  // One of `signIds`: the right answer.
  correctSignId: ContentId,
};

const ExerciseFields = z.discriminatedUnion('type', [
  // Shows the correct sign and asks for its label.
  z.object({ type: z.literal('sign_to_word'), ...ChoiceFields }),
  // Shows the label and asks for the sign.
  z.object({ type: z.literal('word_to_sign'), ...ChoiceFields }),
  // Describes a situation (`prompt`, which never names the answer) and asks for the sign.
  z.object({
    type: z.literal('dialogue_completion'),
    prompt: z.string().trim().min(1).max(EXERCISE_PROMPT_MAX_LENGTH),
    ...ChoiceFields,
  }),
  // Every sign is linked to its own label, so there is no answer to choose.
  z.object({ type: z.literal('match_pairs'), signIds: optionSignIds(EXERCISE_MAX_OPTIONS) }),
  z.object({
    type: z.literal('fingerspelling'),
    signIds: optionSignIds(FINGERSPELLING_MAX_OPTIONS),
    // The word, one sign per letter, all from `signIds`. A sign may repeat.
    spelling: z.array(ContentId).min(FINGERSPELLING_MIN_LETTERS).max(FINGERSPELLING_MAX_LETTERS),
  }),
  // Shows `shownSignId` and asks which option has the same handshape.
  z.object({ type: z.literal('handshape'), shownSignId: ContentId, ...ChoiceFields }),
]);

// POST /v1/admin/lessons/:lessonId/exercises creates (at the end of the lesson); PUT
// /v1/admin/exercises/:exerciseId replaces every field. The BFF copies the label and the
// images of each sign into the exercise, as the app receives it.
export const SaveExerciseRequest = ExerciseFields.superRefine((exercise, ctx) => {
  const refuse = (field: string, message: string) =>
    ctx.addIssue({ code: 'custom', path: [field], message });

  if ('correctSignId' in exercise && !exercise.signIds.includes(exercise.correctSignId)) {
    refuse('correctSignId', 'correctSignId must be one of signIds');
  }
  if (
    exercise.type === 'fingerspelling' &&
    !exercise.spelling.every((id) => exercise.signIds.includes(id))
  ) {
    refuse('spelling', 'every sign of spelling must be one of signIds');
  }
  if (exercise.type === 'handshape' && exercise.signIds.includes(exercise.shownSignId)) {
    refuse('shownSignId', 'shownSignId cannot be one of the options');
  }
});
export type SaveExerciseRequest = z.infer<typeof SaveExerciseRequest>;

export const AdminExercise = SaveExerciseRequest.and(
  z.object({
    id: ContentId,
    // The exercise exactly as the app receives it, for the preview.
    payload: Exercise,
  }),
);
export type AdminExercise = z.infer<typeof AdminExercise>;

// GET /v1/admin/lessons/:lessonId/exercises — the lesson and its exercises in order.
export const AdminLessonExercisesResponse = z.object({
  lesson: z.object({ id: ContentId, title: ContentTitle }),
  exercises: z.array(AdminExercise),
});
export type AdminLessonExercisesResponse = z.infer<typeof AdminLessonExercisesResponse>;

// Study groups and studies

// The sections of the "Estudar" tab. Unlike in the app, empty groups are listed too.
export const AdminStudySummary = z.object({
  id: ContentId,
  title: ContentTitle,
  visible: Visible,
  description: z.string().min(1),
  pageCount: z.number().int().nonnegative(),
});
export type AdminStudySummary = z.infer<typeof AdminStudySummary>;

export const AdminStudyGroup = z.object({
  id: ContentId,
  title: ContentTitle,
  studies: z.array(AdminStudySummary),
});
export type AdminStudyGroup = z.infer<typeof AdminStudyGroup>;

// GET /v1/admin/studies — every group with its studies (hidden ones too), in order. Groups are
// created with POST /v1/admin/study-groups (SaveTitleRequest), renamed with PATCH and
// deleted with DELETE /v1/admin/study-groups/:groupId (409 STUDY_GROUP_NOT_EMPTY while it
// has studies), reordered with PUT /v1/admin/study-groups/order.
export const AdminStudiesResponse = z.object({ groups: z.array(AdminStudyGroup) });
export type AdminStudiesResponse = z.infer<typeof AdminStudiesResponse>;

// GET /v1/admin/studies/:studyId — a study as stored, pages in the format the app
// receives. Sign blocks without `signId` came from before the CMS and must be picked again.
export const AdminStudy = z.object({
  id: ContentId,
  groupId: ContentId,
  title: ContentTitle,
  visible: Visible,
  description: z.string().min(1),
  pages: z.array(StudyPage),
});
export type AdminStudy = z.infer<typeof AdminStudy>;

export const STUDY_MAX_PAGES = 30;
export const STUDY_PAGE_MAX_BLOCKS = 60;

const BlockText = z.string().trim().min(1).max(2000);

// A block as the CMS sends it. A sign block names a registered sign; the BFF copies its label,
// images and description into the page, as it does for exercises.
export const SaveStudyBlock = z.discriminatedUnion('type', [
  z.object({ type: z.literal('heading'), text: z.string().trim().min(1).max(80) }),
  z.object({ type: z.literal('text'), body: BlockText }),
  z.object({ type: z.literal('sign'), signId: ContentId }),
  z.object({ type: z.literal('tip'), body: BlockText }),
]);
export type SaveStudyBlock = z.infer<typeof SaveStudyBlock>;

export const SaveStudyPage = z.object({
  // Kept for an existing page; a new page has none and the BFF gives it one.
  id: ContentId.optional(),
  title: ContentTitle,
  blocks: z.array(SaveStudyBlock).min(1).max(STUDY_PAGE_MAX_BLOCKS),
});
export type SaveStudyPage = z.infer<typeof SaveStudyPage>;

// POST /v1/admin/studies creates (at the end of its group); PUT /v1/admin/studies/:studyId
// replaces every field. A study moved to another group goes to the end of that group.
// Studies of one group are reordered with PUT /v1/admin/study-groups/:groupId/studies/order.
export const SaveStudyRequest = z
  .object({
    groupId: ContentId,
    title: ContentTitle,
    description: z.string().trim().min(1).max(200),
    pages: z.array(SaveStudyPage).min(1).max(STUDY_MAX_PAGES),
  })
  .superRefine((study, ctx) => {
    const seen = new Set<string>();
    study.pages.forEach((page, index) => {
      if (page.id === undefined) return;
      if (seen.has(page.id)) {
        ctx.addIssue({ code: 'custom', path: ['pages', index, 'id'], message: 'Repeated page' });
      }
      seen.add(page.id);
    });
  });
export type SaveStudyRequest = z.infer<typeof SaveStudyRequest>;
