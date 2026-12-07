import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { borderWidth, colors, radius, sizes } from '@/shared/theme';
import { Card, Icon, type CardTone } from '@/shared/ui';

import type { OptionState } from './optionState';

type OptionCardProps = {
  children: ReactNode;
  state: OptionState;
  accessibilityLabel: string;
  disabled: boolean;
  onPress: () => void;
  /** The option is a sign picture instead of a word. */
  sign?: boolean;
};

const tones: Record<OptionState, CardTone> = {
  idle: 'default',
  selected: 'accent',
  correct: 'success',
  wrong: 'danger',
};

// Screen readers hear the outcome too, not only the color change.
const outcomeLabels: Partial<Record<OptionState, string>> = {
  correct: 'resposta certa',
  wrong: 'sua resposta, errada',
};

export function OptionCard({
  children,
  state,
  accessibilityLabel,
  disabled,
  onPress,
  sign = false,
}: OptionCardProps) {
  const outcome = outcomeLabels[state];

  return (
    <Card
      tone={tones[state]}
      plate={sign}
      selected={state === 'selected' || state === 'wrong'}
      accessibilityLabel={outcome ? `${accessibilityLabel}, ${outcome}` : accessibilityLabel}
      onPress={() => {
        if (!disabled) onPress();
      }}
    >
      {children}
      {/* The icon repeats the color so the outcome does not depend on telling green from red. */}
      {state === 'correct' && <OutcomeMark icon="check" color={colors.success} />}
      {state === 'wrong' && <OutcomeMark icon="close" color={colors.danger} />}
    </Card>
  );
}

// A round badge on the corner of the option, cut out from it by a ring of the background.
function OutcomeMark({ icon, color }: { icon: 'check' | 'close'; color: string }) {
  return (
    <View style={[styles.mark, { backgroundColor: color }]}>
      <Icon name={icon} size="lg" color="onBright" />
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    position: 'absolute',
    top: -sizes.plateBadgeOffset,
    right: -sizes.plateBadgeOffset,
    width: sizes.plateBadge,
    height: sizes.plateBadge,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    boxShadow: [
      {
        offsetX: 0,
        offsetY: 0,
        blurRadius: 0,
        spreadDistance: borderWidth.thick,
        color: colors.background,
      },
    ],
  },
});
