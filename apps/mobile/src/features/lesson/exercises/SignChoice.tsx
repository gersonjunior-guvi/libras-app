import type { SignImageSequence } from '@libras/contracts';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';

import { SignSequence } from '../components/SignSequence';
import { lessonGutter } from './layout';
import { OptionCard } from './OptionCard';
import { optionState } from './optionState';

const columns = 2;
const cardPadding = spacing.xl;
// Wide enough for the rings of two marked signs side by side.
const gridGap = spacing['4xl'];

interface SignChoiceProps {
  kicker: string;
  heading: string;
  options: readonly { id: string; images: SignImageSequence }[];
  correctOptionId: string;
  chosenId: string | undefined;
  checked: boolean;
  onChoose: (optionId: string) => void;
}

// A question answered with a sign: a 2×2 grid of signs. The options carry no word, which
// would give the answer away; screen readers hear each sign's alt text instead.
export function SignChoice({
  kicker,
  heading,
  options,
  correctOptionId,
  chosenId,
  checked,
  onChoose,
}: SignChoiceProps) {
  const { width } = useWindowDimensions();
  const cardWidth = (width - lessonGutter * 2 - gridGap * (columns - 1)) / columns;
  const context = { chosenId, correctId: correctOptionId, checked };

  return (
    <View style={styles.container}>
      <View style={styles.prompt}>
        <AppText variant="kicker">{kicker}</AppText>
        <AppText variant="heading" accessibilityRole="header">
          {heading}
        </AppText>
      </View>
      <View style={styles.grid}>
        {options.map((option, index) => (
          <View key={option.id} style={{ width: cardWidth }}>
            <OptionCard
              sign
              state={optionState(option.id, context)}
              accessibilityLabel={`Opção ${index + 1}: ${option.images.map((image) => image.alt).join(', ')}`}
              disabled={checked}
              onPress={() => onChoose(option.id)}
            >
              <SignSequence images={option.images} width={cardWidth - cardPadding * 2} />
            </OptionCard>
          </View>
        ))}
      </View>
      <AppText variant="caption" align="center">
        Toque em um sinal e depois em Verificar
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing['2xl'],
  },
  prompt: {
    gap: spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: gridGap,
  },
});
