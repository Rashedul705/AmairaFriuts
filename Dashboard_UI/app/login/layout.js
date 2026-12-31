import { pageMetadata } from '@/lib/metadata';

export const metadata = {
  ...pageMetadata({
    title: 'Login',
    description: 'Sign in to your Amaira Fruits account to view orders and saved details.',
    path: '/login',
  }),
  robots: { index: false, follow: false },
};

export default function LoginLayout({ children }) {
  return children;
}
