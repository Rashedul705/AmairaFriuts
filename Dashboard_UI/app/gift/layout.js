import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Corporate Fruit Gifting',
  description: 'Send premium orchard gift boxes to employees, clients, and partners with Amaira Fruits corporate gifting.',
  path: '/gift',
});

export default function GiftLayout({ children }) {
  return children;
}
