import { pageMetadata } from '@/lib/metadata';

export const metadata = {
  ...pageMetadata({
    title: 'Create Account',
    description: 'Create an Amaira Fruits account to order mangoes, dried mango, and black garlic.',
    path: '/signup',
  }),
  robots: { index: false, follow: false },
};

export default function SignupLayout({ children }) {
  return children;
}
