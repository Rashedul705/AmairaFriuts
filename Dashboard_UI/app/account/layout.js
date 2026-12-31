import { pageMetadata } from '@/lib/metadata';

export const metadata = {
  ...pageMetadata({
    title: 'My Account',
    description: 'View your Amaira Fruits orders, addresses, and account details.',
    path: '/account',
  }),
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }) {
  return children;
}
