import { AccountForm } from '@/components/account-form';
import { request } from '@/lib/laravel-api';
import { useAppState } from '@/lib/app-state';

// The app only asks for the email; the new password is chosen on the website.
export default function ForgotPasswordScreen() {
  const { t } = useAppState();

  return (
    <AccountForm
      fields={[
        {
          name: 'email',
          label: t.email,
          keyboardType: 'email-address',
          autoComplete: 'username',
          autoCapitalize: 'none',
          autoCorrect: false,
        },
      ]}
      submit={t.sendLink}
      onSubmit={async (values) => {
        const { message } = await request<{ message: string }>('POST', '/forgot-password', {
          body: values,
        });
        return message;
      }}
    />
  );
}
