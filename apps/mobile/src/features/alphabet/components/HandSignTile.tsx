import { Pressable, StyleSheet } from 'react-native';

import { borderWidth, colors, depth, pressedOffset, radius, raised, spacing } from '@/shared/theme';
import { AppText, SignImage } from '@/shared/ui';

import type { HandSign } from '../content/handSigns';

type HandSignTileProps = {
  sign: HandSign;
  width: number;
  selected: boolean;
  onPress: () => void;
};

const tilePadding = spacing.xs;

const kindNames = { letter: 'Letra', number: 'Número' } as const;

export function HandSignTile({ sign, width, selected, onPress }: HandSignTileProps) {
  const edge = selected ? colors.accentDark : colors.edge;
  const ring = selected ? colors.accent : colors.borderSubtle;
  const ringWidth = selected ? borderWidth.thick : borderWidth.hairline;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${kindNames[sign.kind]} ${sign.label}`}
      accessibilityHint="Mostra como fazer o sinal"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        { width, backgroundColor: selected ? colors.accentSoft : colors.surface },
        pressed
          ? [raised(edge, depth.pressed, ring, ringWidth), pressedOffset(depth.sm)]
          : raised(edge, depth.sm, ring, ringWidth),
      ]}
    >
      <SignImage image={sign.images[0]} size={width - tilePadding * 2} compact />
      <AppText variant="subtitle" color={selected ? 'accentText' : 'text'} align="center">
        {sign.label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    gap: spacing['2xs'],
    padding: tilePadding,
    borderRadius: radius.xl,
  },
});
