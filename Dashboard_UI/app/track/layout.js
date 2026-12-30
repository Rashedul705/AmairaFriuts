import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Track Order',
  description: 'Track your Amaira Fruits order status with your order ID or mobile number.',
  path: '/track',
});

export default function TrackLayout({ children }) {
  return children;
}
