import { Button as NativeButton, Host, Text, type ButtonProps } from '@expo/ui';
import { controlSize, frame } from '@expo/ui/swift-ui/modifiers';

type Props = Pick<ButtonProps, 'onPress' | 'disabled' | 'variant' | 'modifiers'> & {
  title: string;
};

/** A full-width native button, for use inside a `Host`. */
export function WideButton({ title, modifiers = [], ...props }: Props) {
  return (
    <NativeButton {...props} modifiers={[controlSize('large'), ...modifiers]}>
      {/* A SwiftUI button is as wide as its label, so the label is what stretches. */}
      <Text modifiers={[frame({ maxWidth: 10_000 })]} textStyle={{ fontWeight: '600' }}>
        {title}
      </Text>
    </NativeButton>
  );
}

/**
 * For React Native screens: brings its own `Host`.
 * Full width, or only as wide as its title when `compact`.
 */
export function Button({ compact, ...props }: Props & { compact?: boolean }) {
  return (
    <Host matchContents={compact ? true : { vertical: true }}>
      {compact ? <NativeButton {...props} label={props.title} /> : <WideButton {...props} />}
    </Host>
  );
}
