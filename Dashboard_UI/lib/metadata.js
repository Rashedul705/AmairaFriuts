const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://amairafruits.com';

export function pageMetadata({ title, description, path }) {
  const url = `${SITE_URL}${path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | Amaira Fruits`,
      description,
      url,
    },
  };
}

export { SITE_URL };
