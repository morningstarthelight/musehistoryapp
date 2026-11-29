import { Button, Column, Host, Icon, Row, ScrollView, Spacer, Text, type IconProps } from '@expo/ui';
import { frame } from '@expo/ui/swift-ui/modifiers';

import { WideButton } from '@/components/button';
import { useAppState } from '@/lib/app-state';

type Props = {
  icon: IconProps['name'];
  title: string;
  text: string;
  /** Why the visitor cannot continue yet, or a status line. */
  note?: string;
  action: string;
  onAction: () => void;
  children?: React.ReactNode;
};

/** One native (SwiftUI) onboarding page: explanation on top, a single action at the bottom. */
export function OnboardingScreen({ icon, title, text, note, action, onAction, children }: Props) {
  const { t, toggleLang } = useAppState();

  return (
    <Host style={{ flex: 1 }}>
      <Column spacing={16} style={{ padding: 24 }}>
        <Row>
          <Spacer flexible />
          <Button variant="text" label={t.otherLanguage} onPress={toggleLang} />
        </Row>
        {/* Scrolls so large Dynamic Type never hides the text or the button. */}
        <ScrollView>
          <Column
            alignment="center"
            spacing={16}
            style={{ paddingTop: 8 }}
            modifiers={[frame({ maxWidth: 10_000 })]}>
            <Icon name={icon} size={56} accessibilityLabel={title} />
            <Text textStyle={{ fontSize: 28, fontWeight: 'bold', textAlign: 'center' }}>
              {title}
            </Text>
            <Text textStyle={{ fontSize: 17, textAlign: 'center' }}>{text}</Text>
            {children}
            {note ? (
              <Text textStyle={{ fontSize: 15, fontWeight: '600', textAlign: 'center' }}>
                {note}
              </Text>
            ) : null}
          </Column>
        </ScrollView>
        <WideButton title={action} onPress={onAction} />
      </Column>
    </Host>
  );
}
