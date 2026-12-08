import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { Exercise } from '@libras/contracts';
import { z } from 'zod';

import { buildExercise, shownSignIds } from '../src/modules/authoring/domain/CmsExercise';
import { DrizzleCmsExerciseRepository } from '../src/modules/authoring/infrastructure/DrizzleCmsExerciseRepository';
import { DrizzleCmsSignRepository } from '../src/modules/authoring/infrastructure/DrizzleCmsSignRepository';
import { createDatabase, type DbExecutor } from '../src/shared/infrastructure/db/client';
import { ALPHABET_LESSONS } from './seed/alphabetUnit';
import { planLessonUpdate } from './seed/lessonUpdate';

// Brings the lessons of "Alfabeto e numerais" in a database that already has content to the
// plan in seed/alphabetUnit.ts (the seed only fills an empty one). The exercises are built from
// the signs in the database, so they get the pictures and labels the CMS has now.
//
//   pnpm --filter bff content:alphabet                    # only shows what would change
//   pnpm --filter bff content:alphabet --apply            # saves a backup and changes it
//   pnpm --filter bff content:alphabet --restore <file>   # puts a backup back
//
// Learners see the change at once. The BFF and the app must already know every exercise type:
// an older one cannot open a lesson that has a type it does not know.

const Backup = z.array(z.object({ lessonId: z.string(), exercises: z.array(Exercise) }));
type Backup = z.infer<typeof Backup>;

const BACKUP_DIR = new URL('../content-backups/', import.meta.url);

const print = (line: string) => process.stdout.write(`${line}\n`);

async function currentLessons(db: DbExecutor): Promise<Backup> {
  const repository = new DrizzleCmsExerciseRepository(db);
  const lessons: Backup = [];
  for (const { id } of ALPHABET_LESSONS) {
    const found = await repository.listByLesson(id);
    if (found) lessons.push({ lessonId: id, exercises: found.exercises });
    else print(`! Lesson ${id} does not exist in this database: skipped.`);
  }
  return lessons;
}

async function saveBackup(lessons: Backup): Promise<string> {
  await mkdir(BACKUP_DIR, { recursive: true });
  const name = `alphabet-${new Date().toISOString().replaceAll(/[:.]/g, '-')}.json`;
  const file = new URL(name, BACKUP_DIR);
  await writeFile(file, JSON.stringify(lessons, null, 2));
  return fileURLToPath(file);
}

async function update(db: DbExecutor, lessons: Backup, apply: boolean): Promise<void> {
  const repository = new DrizzleCmsExerciseRepository(db);
  const usedSignIds = ALPHABET_LESSONS.flatMap(({ exercises }) =>
    exercises.flatMap(({ fields }) => shownSignIds(fields)),
  );
  const signs = await new DrizzleCmsSignRepository(db).findByIds([...new Set(usedSignIds)]);
  const signsById = new Map(signs.map((sign) => [sign.id, sign]));

  for (const { lessonId, exercises: current } of lessons) {
    const planned = ALPHABET_LESSONS.find(({ id }) => id === lessonId)?.exercises ?? [];
    const { removed, added, order } = planLessonUpdate(lessonId, current, planned);
    // Built in the simulation too, so a missing sign shows up before anything changes.
    const created = added.map(({ id, fields }) => buildExercise(id, fields, signsById));

    print(`\n${lessonId}: ${current.length} -> ${order.length} exercises`);
    for (const { id } of removed) print(`  - ${id}`);
    for (const { id } of created) print(`  + ${id}`);
    print(`  order: ${order.map((id) => id.replace(`${lessonId}:`, '')).join(', ')}`);
    if (!apply) continue;

    for (const { id } of removed) await repository.delete(id);
    for (const exercise of created) await repository.create(lessonId, exercise);
    await repository.reorder(lessonId, order);
  }
}

// Puts each lesson back exactly as it was, also removing what was added since the backup.
async function restore(db: DbExecutor, backup: Backup): Promise<void> {
  const repository = new DrizzleCmsExerciseRepository(db);
  for (const { lessonId, exercises } of backup) {
    const current = await repository.listByLesson(lessonId);
    for (const { id } of current?.exercises ?? []) await repository.delete(id);
    for (const exercise of exercises) await repository.create(lessonId, exercise);
    print(`${lessonId}: ${exercises.length} exercises restored`);
  }
}

const { values } = parseArgs({
  options: { apply: { type: 'boolean', default: false }, restore: { type: 'string' } },
});
const { DATABASE_URL } = z
  .object({ DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }) })
  .parse(process.env);
const database = createDatabase(DATABASE_URL);

try {
  if (values.restore) {
    const backup = Backup.parse(JSON.parse(await readFile(values.restore, 'utf8')));
    await database.db.transaction((tx) => restore(tx, backup));
  } else {
    const { apply } = values;
    await database.db.transaction(async (tx) => {
      const lessons = await currentLessons(tx);
      if (apply) print(`Backup: ${await saveBackup(lessons)}`);
      await update(tx, lessons, apply);
    });
    print(apply ? '\nDone.' : '\nNothing was changed. Run again with --apply to change it.');
  }
} finally {
  await database.close();
}
