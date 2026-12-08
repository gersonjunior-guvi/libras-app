import { SignChoice } from './SignChoice';
import type { ExerciseProps } from './types';

// "Você esbarrou sem querer em alguém. Qual sinal você faz?": a situation answered with a sign.
export function DialogueCompletion({
  exercise,
  answer,
  checked,
  onAnswerChange,
}: ExerciseProps<'dialogue_completion'>) {
  return (
    <SignChoice
      kicker="Complete o diálogo"
      heading={exercise.prompt}
      options={exercise.options}
      correctOptionId={exercise.correctOptionId}
      chosenId={answer?.optionId}
      checked={checked}
      onChoose={(optionId) => onAnswerChange({ type: 'dialogue_completion', optionId })}
    />
  );
}
