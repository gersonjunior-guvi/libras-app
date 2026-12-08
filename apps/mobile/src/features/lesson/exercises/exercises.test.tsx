import type { Exercise, ExerciseAnswer } from '@libras/contracts';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ExerciseView } from './ExerciseView';

const labeled = (label: string) => ({
  id: label,
  label,
  images: [{ url: `https://cdn.example/${label}.png`, alt: `mão ${label}` }],
});

const onAnswerChange = jest.fn<void, [ExerciseAnswer | null]>();

const view = (exercise: Exercise, checked = false) => (
  <ExerciseView
    exercise={exercise}
    answer={null}
    checked={checked}
    onAnswerChange={onAnswerChange}
  />
);

const tap = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => onAnswerChange.mockReset());

describe('MatchPairs', () => {
  const exercise: Exercise = {
    id: 'pairs',
    type: 'match_pairs',
    pairs: [labeled('A'), labeled('B')],
  };

  it('answers once every sign is linked and takes it back when a link is undone', async () => {
    await render(view(exercise));

    await tap(/mão A/);
    await tap('B');
    expect(onAnswerChange).toHaveBeenLastCalledWith(null);
    await tap('A');
    await tap(/mão B/);
    expect(onAnswerChange).toHaveBeenLastCalledWith({
      type: 'match_pairs',
      matches: [
        { signId: 'A', wordId: 'B' },
        { signId: 'B', wordId: 'A' },
      ],
    });

    await tap('B, par 1');
    expect(onAnswerChange).toHaveBeenLastCalledWith(null);
  });

  it('says which links were wrong after checking', async () => {
    const { rerender } = await render(view(exercise));
    for (const name of [/mão A/, 'B', /mão B/, 'A']) await tap(name);

    await rerender(view(exercise, true));

    expect(screen.getAllByRole('button', { name: /sua resposta, errada/ })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'A, resposta certa' })).toBeTruthy();
  });
});

describe('Fingerspelling', () => {
  const exercise: Exercise = {
    id: 'spell',
    type: 'fingerspelling',
    word: 'OVO',
    options: [labeled('V'), labeled('O')],
    correctOptionIds: ['O', 'V', 'O'],
  };

  it('uses a sign twice, erases the last one and answers when the word is full', async () => {
    await render(view(exercise));

    await tap(/mão O/);
    await tap(/mão O/);
    await tap('Apagar a última letra');
    await tap(/mão V/);
    expect(onAnswerChange).toHaveBeenLastCalledWith(null);
    await tap(/mão O/);

    expect(onAnswerChange).toHaveBeenLastCalledWith({
      type: 'fingerspelling',
      optionIds: ['O', 'V', 'O'],
    });
  });

  it('shows the right spelling after a wrong one', async () => {
    const { rerender } = await render(view(exercise));
    for (const name of [/mão V/, /mão V/, /mão O/]) await tap(name);

    await rerender(view(exercise, true));

    expect(screen.getByText('Resposta certa')).toBeTruthy();
    expect(screen.getByLabelText('O: mão V, errada')).toBeTruthy();
  });
});

describe('Handshape', () => {
  const exercise: Exercise = {
    id: 'hand',
    type: 'handshape',
    sign: labeled('J'),
    options: [labeled('L'), labeled('I')],
    correctOptionId: 'I',
  };

  it('names the options only after checking', async () => {
    const { rerender } = await render(view(exercise));
    expect(screen.queryByText('I')).toBeNull();
    await tap(/mão I/);
    expect(onAnswerChange).toHaveBeenLastCalledWith({ type: 'handshape', optionId: 'I' });

    await rerender(view(exercise, true));
    expect(screen.getByText('I')).toBeTruthy();
  });
});
