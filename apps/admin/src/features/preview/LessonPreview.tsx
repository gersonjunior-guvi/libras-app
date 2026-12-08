'use client';

import type { Exercise, SignImageSequence } from '@libras/contracts';
import { useState, type ReactNode } from 'react';

import { SignThumb } from '@/features/signs/SignThumb';
import { Button } from '@/shared/ui';

import { PhoneFrame } from './PhoneFrame';

function Frames({ images, size }: { images: SignImageSequence; size: 'sm' | 'md' | 'lg' }) {
  return (
    <div className="flex flex-wrap justify-center gap-1">
      {images.map((image, index) => (
        <SignThumb key={`${image.url}-${index}`} url={image.url} alt={image.alt} size={size} />
      ))}
    </div>
  );
}

const optionBase =
  'grid min-h-12 cursor-pointer place-items-center rounded-md bg-surface p-3 font-bold text-text shadow-[inset_0_0_0_2px_var(--color-border)] disabled:cursor-default';

type OptionLook = 'idle' | 'chosen' | 'correct' | 'wrong';

const optionLooks: Record<OptionLook, string> = {
  idle: optionBase,
  chosen: `${optionBase} bg-accent-soft shadow-[inset_0_0_0_2px_var(--color-accent)]`,
  correct: `${optionBase} bg-success-soft text-success-dark shadow-[inset_0_0_0_2px_var(--color-success)]`,
  wrong: `${optionBase} bg-danger-soft text-danger-dark shadow-[inset_0_0_0_2px_var(--color-danger)]`,
};

function choiceLook(id: string, chosen: string | null, correct: string, checked: boolean) {
  if (checked && id === correct) return optionLooks.correct;
  if (id !== chosen) return optionLooks.idle;
  return checked ? optionLooks.wrong : optionLooks.chosen;
}

function Prompt({ kicker, children }: { kicker: string; children: ReactNode }) {
  return (
    <div className="grid gap-1">
      <p className="text-[12px] font-bold tracking-wide text-text-muted uppercase">{kicker}</p>
      <p className="text-xl font-bold">{children}</p>
    </div>
  );
}

interface ScreenProps<E extends Exercise = Exercise> {
  exercise: E;
  checked: boolean;
  // Whether the answer is right; null while it is incomplete.
  onAnswer: (correct: boolean | null) => void;
}
type ExerciseOf<T extends Exercise['type']> = Extract<Exercise, { type: T }>;

// The exercises with one right option.
function ChoiceScreen({
  exercise,
  checked,
  onAnswer,
}: ScreenProps<ExerciseOf<'sign_to_word' | 'word_to_sign' | 'dialogue_completion' | 'handshape'>>) {
  const [chosen, setChosen] = useState<string | null>(null);
  const optionProps = (id: string) => ({
    type: 'button' as const,
    className: choiceLook(id, chosen, exercise.correctOptionId, checked),
    disabled: checked,
    onClick: () => {
      setChosen(id);
      onAnswer(id === exercise.correctOptionId);
    },
  });

  if (exercise.type === 'sign_to_word') {
    return (
      <>
        <Prompt kicker="Reconheça o sinal">O que este sinal significa?</Prompt>
        <div className="rounded-lg bg-accent-soft p-4">
          <Frames images={exercise.images} size="lg" />
        </div>
        <div className="grid gap-2">
          {exercise.options.map((option) => (
            <button key={option.id} {...optionProps(option.id)}>
              {option.label}
            </button>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      {exercise.type === 'word_to_sign' && (
        <Prompt kicker="Escolha o sinal">
          Qual destes sinais significa{' '}
          <span className="text-accent">{exercise.word.toLocaleUpperCase('pt-BR')}</span>?
        </Prompt>
      )}
      {exercise.type === 'dialogue_completion' && (
        <Prompt kicker="Complete o diálogo">{exercise.prompt}</Prompt>
      )}
      {exercise.type === 'handshape' && (
        <>
          <Prompt kicker="Compare as mãos">
            Qual destes sinais usa a mesma mão de {exercise.sign.label}?
          </Prompt>
          <div className="rounded-lg bg-accent-soft p-4">
            <Frames images={exercise.sign.images} size="md" />
          </div>
        </>
      )}
      <div className="grid grid-cols-2 gap-2">
        {exercise.options.map((option, index) => (
          <button key={option.id} aria-label={`Opção ${index + 1}`} {...optionProps(option.id)}>
            <Frames images={option.images} size="md" />
            {checked && 'label' in option && option.label}
          </button>
        ))}
      </div>
    </>
  );
}

// Simpler than the app: the signs are linked one by one, from top to bottom, and the words
// are in reverse order instead of shuffled.
function MatchPairsScreen({ exercise, checked, onAnswer }: ScreenProps<ExerciseOf<'match_pairs'>>) {
  const { pairs } = exercise;
  const [linked, setLinked] = useState<string[]>([]);

  function change(next: string[]) {
    setLinked(next);
    onAnswer(
      next.length === pairs.length ? pairs.every((pair, index) => pair.id === next[index]) : null,
    );
  }
  function signLook(index: number): OptionLook {
    if (checked) return linked[index] === pairs[index]?.id ? 'correct' : 'wrong';
    return index === linked.length ? 'chosen' : 'idle';
  }

  return (
    <>
      <Prompt kicker={`${linked.length} de ${pairs.length} pares`}>
        Ligue cada sinal ao seu significado
      </Prompt>
      <div className="grid grid-cols-2 gap-2">
        <ol className="grid gap-2">
          {pairs.map((pair, index) => (
            <li key={pair.id} className={optionLooks[signLook(index)]}>
              <Frames images={pair.images} size="sm" />
              {index + 1}
              {checked && ` · ${pair.label}`}
            </li>
          ))}
        </ol>
        <div className="grid gap-2">
          {[...pairs].reverse().map((pair) => {
            const position = linked.indexOf(pair.id);
            return (
              <button
                key={pair.id}
                type="button"
                className={optionLooks.idle}
                disabled={checked || position >= 0}
                onClick={() => change([...linked, pair.id])}
              >
                {pair.label}
                {position >= 0 && ` · ${position + 1}`}
              </button>
            );
          })}
        </div>
      </div>
      {linked.length > 0 && !checked && (
        <Button variant="ghost" size="sm" onClick={() => change(linked.slice(0, -1))}>
          Desfazer último par
        </Button>
      )}
    </>
  );
}

function FingerspellingScreen({
  exercise,
  checked,
  onAnswer,
}: ScreenProps<ExerciseOf<'fingerspelling'>>) {
  const { correctOptionIds, options, word } = exercise;
  const [spelled, setSpelled] = useState<string[]>([]);
  const full = spelled.length === correctOptionIds.length;

  function change(next: string[]) {
    setSpelled(next);
    onAnswer(
      next.length === correctOptionIds.length
        ? correctOptionIds.every((id, index) => id === next[index])
        : null,
    );
  }

  return (
    <>
      <Prompt kicker="Um sinal por vez">
        {/^\d+$/.test(word) ? `Forme o número ${word}` : `Soletre ${word}`}
      </Prompt>
      <p className="text-center text-xl font-bold" aria-label="Sua resposta">
        {correctOptionIds
          .map((_, index) => options.find((option) => option.id === spelled[index])?.label ?? '_')
          .join(' ')}
      </p>
      <div className="grid grid-cols-3 gap-2">
        {options.map((option, index) => (
          <button
            key={option.id}
            type="button"
            aria-label={`Opção ${index + 1}`}
            className={optionLooks.idle}
            disabled={checked || full}
            onClick={() => change([...spelled, option.id])}
          >
            <Frames images={option.images} size="sm" />
            {checked && option.label}
          </button>
        ))}
      </div>
      {spelled.length > 0 && !checked && (
        <Button variant="ghost" size="sm" onClick={() => change(spelled.slice(0, -1))}>
          Apagar o último sinal
        </Button>
      )}
    </>
  );
}

function ExerciseScreen({ exercise, ...props }: ScreenProps) {
  switch (exercise.type) {
    case 'sign_to_word':
    case 'word_to_sign':
    case 'dialogue_completion':
    case 'handshape':
      return <ChoiceScreen exercise={exercise} {...props} />;
    case 'match_pairs':
      return <MatchPairsScreen exercise={exercise} {...props} />;
    case 'fingerspelling':
      return <FingerspellingScreen exercise={exercise} {...props} />;
  }
}

// Plays the lesson as the learner would: pick, check, see the verdict. Nothing is graded or
// saved; the BFF is never asked.
export function LessonPreview({ title, exercises }: { title: string; exercises: Exercise[] }) {
  const [index, setIndex] = useState(0);
  // Whether the current answer is right; null while it is incomplete.
  const [correct, setCorrect] = useState<boolean | null>(null);
  const [checked, setChecked] = useState(false);
  const exercise = exercises[index];

  function restart() {
    setIndex(0);
    setCorrect(null);
    setChecked(false);
  }

  function next() {
    setIndex((current) => current + 1);
    setCorrect(null);
    setChecked(false);
  }

  return (
    <PhoneFrame title={title}>
      <div
        className="h-3 overflow-hidden rounded-full bg-border"
        role="progressbar"
        aria-label="Progresso da lição"
        aria-valuemin={0}
        aria-valuemax={exercises.length}
        aria-valuenow={index}
      >
        <div
          className="h-full rounded-full bg-success"
          style={{ width: `${(index / Math.max(exercises.length, 1)) * 100}%` }}
        />
      </div>

      {exercise ? (
        <>
          <ExerciseScreen
            key={exercise.id}
            exercise={exercise}
            checked={checked}
            onAnswer={setCorrect}
          />
          {checked ? (
            <div
              role="status"
              className={`grid gap-2 rounded-md p-4 ${
                correct ? 'bg-success-soft text-success-dark' : 'bg-danger-soft text-danger-dark'
              }`}
            >
              <p className="text-lg font-bold">{correct ? 'Isso!' : 'Ainda não'}</p>
              <p>{correct ? 'Muito bem, continue assim.' : 'A resposta certa está marcada.'}</p>
              <Button variant="primary" onClick={next}>
                Continuar
              </Button>
            </div>
          ) : (
            <Button variant="primary" disabled={correct === null} onClick={() => setChecked(true)}>
              Verificar
            </Button>
          )}
        </>
      ) : (
        <div className="grid gap-3 text-center">
          <p className="text-xl font-bold">Lição concluída!</p>
          <p className="text-text-muted">Na prévia nada é gravado: sem XP nem streak.</p>
          <Button variant="secondary" onClick={restart}>
            Recomeçar
          </Button>
        </div>
      )}
    </PhoneFrame>
  );
}
