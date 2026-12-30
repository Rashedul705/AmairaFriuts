import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Contact Us',
  description: 'Contact Amaira Fruits for orders, delivery questions, and orchard-fresh fruit support in Bangladesh.',
  path: '/contact',
});

export default function ContactLayout({ children }) {
  return children;
}
