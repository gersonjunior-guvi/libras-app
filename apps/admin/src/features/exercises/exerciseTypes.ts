import type { AdminExerciseType } from '@libras/contracts';

// How each exercise type is named and explained in the CMS.
export const exerciseTypes: Record<AdminExerciseType, { name: string; explanation: string }> = {
  sign_to_word: {
    name: 'Sinal → palavra',
    explanation: 'O aluno vê o sinal da resposta certa e escolhe o nome dele entre as opções.',
  },
  word_to_sign: {
    name: 'Palavra → sinal',
    explanation: 'O aluno lê o nome da resposta certa e escolhe o sinal entre as opções.',
  },
  dialogue_completion: {
    name: 'Situação → sinal',
    explanation: 'O aluno lê uma situação do dia a dia e escolhe o sinal que responde a ela.',
  },
  match_pairs: {
    name: 'Ligar pares',
    explanation: 'O aluno liga cada sinal ao nome dele. Os nomes são embaralhados no app.',
  },
  fingerspelling: {
    name: 'Soletração',
    explanation: 'O aluno lê uma palavra (ou número) e toca nos sinais dela, um por letra.',
  },
  handshape: {
    name: 'Mesma mão',
    explanation: 'O aluno vê um sinal e escolhe outro feito com a mesma configuração de mão.',
  },
};
