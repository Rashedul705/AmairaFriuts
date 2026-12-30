import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Your Cart',
  description: 'Review the fresh fruits and packs in your Amaira Fruits cart before checkout.',
  path: '/cart',
});

export default function CartLayout({ children }) {
  return children;
}
