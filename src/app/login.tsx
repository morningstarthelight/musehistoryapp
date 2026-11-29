import { FieldGroup } from '@expo/ui';
import { router } from 'expo-router';
import { useState } from 'react';

import { AccountForm, LinkButton, type Field } from '@/components/account-form';
import { ApiError } from '@/lib/laravel-api';
import { useAppState } from '@/lib/app-state';

export default function LoginScreen() {
  const { t, toggleLang, authenticate } = useAppState();
  // Asked for only by accounts with two-factor authentication.
  const [needsCode, setNeedsCode] = useState(false);

  const fields: Field[] = [
    {
      name: 'email',
      label: t.email,
      keyboardType: 'email-address',
      autoComplete: 'username',
      autoCapitalize: 'none',
      autoCorrect: false,
    },
    { name: 'password', label: t.password, secureTextEntry: true, autoComplete: 'current-password' },
  ];
  if (needsCode) {
    fields.push({
      name: 'code',
      label: t.code,
      keyboardType: 'number-pad',
      autoComplete: 'one-time-code',
    });
  }

  return (
    <AccountForm
      fields={fields}
      submit={t.login}
      onSubmit={async (values) => {
        try {
          await authenticate('/tokens', values);
        } catch (error) {
          if (error instanceof ApiError && error.errors.code) setNeedsCode(true);
          throw error;
        }
      }}>
      <FieldGroup.Section>
        <LinkButton label={t.register} onPress={() => router.push('/register')} />
        <LinkButton label={t.forgot} onPress={() => router.push('/forgot-password')} />
        <LinkButton label={t.otherLanguage} onPress={toggleLang} />
      </FieldGroup.Section>
    </AccountForm>
  );
}
