import { Button, Column, FieldGroup, Host, Text, TextInput, type TextInputProps } from '@expo/ui';
import { buttonStyle, listRowBackground, listRowInsets, tint } from '@expo/ui/swift-ui/modifiers';
import { useRef, useState, type ReactNode } from 'react';

import { WideButton } from '@/components/button';
import { ApiError, formErrors, type FieldErrors } from '@/lib/laravel-api';
import { useAppState } from '@/lib/app-state';

export type Field = { name: string; label: string } & Pick<
  TextInputProps,
  'autoComplete' | 'autoCapitalize' | 'autoCorrect' | 'keyboardType' | 'secureTextEntry'
>;

type Props = {
  fields: Field[];
  submit: string;
  /** The submit button destroys something, so it is red. */
  destructive?: boolean;
  /** Receives what was typed, keyed by field name. A returned string is shown as the result. */
  onSubmit: (values: Record<string, string>) => Promise<string | void>;
  /** Heading of the fields' section. */
  title?: string;
  /** Sections above the fields. */
  before?: ReactNode;
  /** Sections below the submit button. */
  children?: ReactNode;
};

function Message({ children, error }: { children: string; error?: boolean }) {
  return <Text textStyle={{ fontSize: 15, color: error ? '#ff3b30' : undefined }}>{children}</Text>;
}

/** A native (SwiftUI) form that shows the server's messages under the field they belong to. */
export function AccountForm({
  fields,
  submit,
  destructive,
  onSubmit,
  title,
  before,
  children,
}: Props) {
  const { t } = useAppState();
  const values = useRef<Record<string, string>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true);
    setErrors({});
    setResult('');
    let wait = 0;
    try {
      setResult((await onSubmit(values.current)) ?? '');
    } catch (error) {
      console.warn(error);
      setErrors(formErrors(error, t));
      if (error instanceof ApiError && error.status === 429) wait = error.retryAfter || 60;
    }
    // After "too many requests" the button stays off for as long as the server asks.
    setTimeout(() => setBusy(false), wait * 1000);
  }

  // Messages for a field that is not on screen must not disappear.
  const names = fields.map((field) => field.name);
  const general = Object.keys(errors)
    .filter((key) => !names.includes(key))
    .flatMap((key) => errors[key]);

  return (
    <Host style={{ flex: 1 }}>
      <FieldGroup>
        {before}
        <FieldGroup.Section title={title}>
          {fields.map(({ name, label, ...input }) => (
            <Column key={name} alignment="start" spacing={4}>
              <TextInput
                {...input}
                placeholder={label}
                accessibilityLabel={label}
                onChangeText={(text) => {
                  values.current[name] = text;
                }}
              />
              {errors[name] ? <Message error>{errors[name].join('\n')}</Message> : null}
            </Column>
          ))}
        </FieldGroup.Section>
        <FieldGroup.Section>
          <WideButton
            title={submit}
            onPress={send}
            disabled={busy}
            // No card behind it: the button itself is the row.
            modifiers={[
              listRowBackground('#00000000'),
              listRowInsets({ top: 0, bottom: 0, leading: 0, trailing: 0 }),
              ...(destructive ? [tint('#ff3b30')] : []),
            ]}
          />
          {general.length ? <Message error>{general.join('\n')}</Message> : null}
          {result ? <Message>{result}</Message> : null}
        </FieldGroup.Section>
        {children}
      </FieldGroup>
    </Host>
  );
}

/** A form row that acts, tinted like a link. */
export function LinkButton(props: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Button variant="text" modifiers={[buttonStyle('borderless')]} {...props} />;
}
