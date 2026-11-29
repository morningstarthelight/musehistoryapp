import { AccountForm } from '@/components/account-form';
import { useAppState } from '@/lib/app-state';

export default function RegisterScreen() {
  const { t, authenticate } = useAppState();

  return (
    <AccountForm
      fields={[
        { name: 'name', label: t.name, autoComplete: 'name', autoCapitalize: 'words' },
        {
          name: 'email',
          label: t.email,
          keyboardType: 'email-address',
          autoComplete: 'username',
          autoCapitalize: 'none',
          autoCorrect: false,
        },
        { name: 'password', label: t.password, secureTextEntry: true, autoComplete: 'new-password' },
        {
          name: 'password_confirmation',
          label: t.confirmPassword,
          secureTextEntry: true,
          autoComplete: 'new-password',
        },
      ]}
      submit={t.register}
      onSubmit={(values) => authenticate('/register', values)}
    />
  );
}
