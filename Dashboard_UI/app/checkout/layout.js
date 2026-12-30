import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Checkout',
  description: 'Enter delivery details and review your Amaira Fruits order.',
  path: '/checkout',
});

export default function CheckoutLayout({ children }) {
  return children;
}
