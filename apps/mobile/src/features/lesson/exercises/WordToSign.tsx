import { SignChoice } from './SignChoice';
import type { ExerciseProps } from './types';

// "Qual destes sinais significa BOM DIA?"
export function WordToSign({
  exercise,
  answer,
  checked,
  onAnswerChange,
}: ExerciseProps<'word_to_sign'>) {
  return (
    <SignChoice
      kicker="Escolha o sinal"
      heading={`Qual destes sinais significa ${exercise.word.toLocaleUpperCase('pt-BR')}?`}
      options={exercise.options}
      correctOptionId={exercise.correctOptionId}
      chosenId={answer?.optionId}
      checked={checked}
      onChoose={(optionId) => onAnswerChange({ type: 'word_to_sign', optionId })}
    />
  );
}
