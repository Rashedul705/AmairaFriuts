import { pageMetadata } from '@/lib/metadata';

export const metadata = {
  ...pageMetadata({
    title: 'Forgot Password',
    description: 'Reset the password for your Amaira Fruits account.',
    path: '/forgot-password',
  }),
  robots: { index: false, follow: false },
};

export default function ForgotPasswordLayout({ children }) {
  return children;
}
