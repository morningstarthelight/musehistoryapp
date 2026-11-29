import { FieldGroup, Text } from '@expo/ui';
import { Alert } from 'react-native';

import { AccountForm, LinkButton } from '@/components/account-form';
import { ApiError, request } from '@/lib/laravel-api';
import { useAppState } from '@/lib/app-state';

export default function AccountScreen() {
  const { t, token, user, signOut, forget } = useAppState();

  const confirmDelete = () =>
    new Promise<boolean>((resolve) =>
      Alert.alert(t.deleteAccount, t.deleteWarning, [
        { text: t.cancel, style: 'cancel', onPress: () => resolve(false) },
        { text: t.deleteAccount, style: 'destructive', onPress: () => resolve(true) },
      ])
    );

  return (
    // The form is the account deletion: the API asks for the password.
    <AccountForm
      title={t.deleteAccount}
      before={
        <FieldGroup.Section>
          {user ? <Text textStyle={{ fontSize: 22, fontWeight: 'bold' }}>{user.name}</Text> : null}
          {user ? <Text>{user.email}</Text> : null}
          {user && !user.email_verified_at ? (
            <Text textStyle={{ fontSize: 15 }}>{t.unverified}</Text>
          ) : null}
          <LinkButton label={t.logOut} onPress={signOut} />
        </FieldGroup.Section>
      }
      fields={[
        {
          name: 'password',
          label: t.password,
          secureTextEntry: true,
          autoComplete: 'current-password',
        },
      ]}
      submit={t.deleteAccount}
      destructive
      onSubmit={async (values) => {
        if (!(await confirmDelete())) return;
        try {
          await request('DELETE', '/user', { token, body: values });
        } catch (error) {
          if (!(error instanceof ApiError && error.status === 401)) throw error;
        }
        forget();
      }}
    />
  );
}
