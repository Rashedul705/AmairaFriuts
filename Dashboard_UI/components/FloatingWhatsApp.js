'use client';

import { usePathname } from 'next/navigation';

export default function FloatingWhatsApp() {
  const pathname = usePathname();
  if (pathname && pathname.startsWith('/admin')) return null;

  return (
    <a
      href="https://wa.me/8801740414134?text=Hello%20Amaira%20Fruits!%20I'd%20like%20to%20know%20more%20about%20your%20products."
      className="floating-whatsapp"
      target="_blank"
      rel="noopener noreferrer"
      title="Chat on WhatsApp"
    >
      💬
    </a>
  );
}
