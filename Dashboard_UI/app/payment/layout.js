import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Payment',
  description: 'Choose cash on delivery, bKash, or Nagad to complete your Amaira Fruits order.',
  path: '/payment',
});

export default function PaymentLayout({ children }) {
  return children;
}
