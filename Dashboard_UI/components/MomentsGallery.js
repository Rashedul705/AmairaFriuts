'use client';

import { useState } from 'react';
import Image from 'next/image';

const FALLBACK_SRC = '/assets/moments/mango-pile.jpg';

const MOMENTS = [
  { src: '/assets/moments/mango-pile.jpg', alt: 'Ripe mangoes piled together' },
  { src: '/assets/moments/sliced-mango.jpg', alt: 'Sliced ripe mango ready to serve' },
  { src: '/assets/moments/mango-tree.jpg', alt: 'Fresh mango on a clean background' },
  { src: '/assets/moments/fresh-fruit.jpg', alt: 'Basket of fresh seasonal fruit' },
  { src: '/assets/moments/fruit-bowl.jpg', alt: 'Assorted fresh fruit spread' },
  { src: '/assets/moments/fruit-cup.jpg', alt: 'Fruit bowl with mango, berries, and citrus' },
];

function MomentImage({ src, alt }) {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #f3f7ef, #e7f0df)',
          color: 'var(--primary)',
          fontSize: '1.75rem',
        }}
      >
        🥭
      </div>
    );
  }

  return (
    <Image
      src={currentSrc}
      alt={alt}
      fill
      sizes="(max-width: 768px) 50vw, 16vw"
      style={{ objectFit: 'cover' }}
      loading="lazy"
      onError={() => {
        if (currentSrc !== FALLBACK_SRC) setCurrentSrc(FALLBACK_SRC);
        else setFailed(true);
      }}
    />
  );
}

export default function MomentsGallery() {
  return (
    <div className="moments-gallery-grid">
      {MOMENTS.map((item) => (
        <div key={item.src} className="moment-gallery-item" style={{ position: 'relative', aspectRatio: '1/1', overflow: 'hidden' }}>
          <MomentImage src={item.src} alt={item.alt} />
        </div>
      ))}
    </div>
  );
}
