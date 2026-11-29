import { Host } from '@expo/ui';
import { Button, Label, VStack, type ButtonProps, type LabelProps } from '@expo/ui/swift-ui';
import { buttonStyle, controlSize, foregroundStyle, frame } from '@expo/ui/swift-ui/modifiers';
import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export const secondary = foregroundStyle({ type: 'hierarchical', style: 'secondary' });

type LinesProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  align?: 'leading' | 'center';
  spacing?: number;
};

/** Native text lines: as wide as the parent allows, as tall as the text. */
// `ignoreSafeArea`: in a scroll view, a Host passing under the header would otherwise shift its
// content down without growing, and the next view would cover the last line.
export function Lines({ children, style, align = 'leading', spacing = Spacing.half }: LinesProps) {
  return (
    <Host matchContents={{ vertical: true }} ignoreSafeArea="all" style={style}>
      <VStack
        alignment={align}
        spacing={spacing}
        modifiers={[frame({ maxWidth: 10_000, alignment: align })]}>
        {children}
      </VStack>
    </Host>
  );
}

/** Related text on its own surface, like an inset grouped section. */
export function Card({ children, spacing }: Pick<LinesProps, 'children' | 'spacing'>) {
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <Lines spacing={spacing}>{children}</Lines>
    </ThemedView>
  );
}

type ActionProps = {
  title: string;
  icon: LabelProps['systemImage'];
  onPress: ButtonProps['onPress'];
  prominent?: boolean;
};

/** A large native button with a symbol, as wide as it is allowed to be. Use inside a `Host`. */
export function ActionButton({ title, icon, onPress, prominent }: ActionProps) {
  return (
    <Button
      onPress={onPress}
      modifiers={[
        buttonStyle(prominent ? 'borderedProminent' : 'bordered'),
        controlSize('large'),
      ]}>
      <Label title={title} systemImage={icon} modifiers={[frame({ maxWidth: 10_000 })]} />
    </Button>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, borderRadius: 20, borderCurve: 'continuous' },
});
