'use client';

import { useEffect, useState } from 'react';
import { DEFAULT_STORE_INFO, normalizeStoreInfo } from '@/lib/orderDisplay';
import { fetchStoreSettings } from '@/lib/store';

export default function StoreAddressText() {
  const [address, setAddress] = useState(DEFAULT_STORE_INFO.address);

  useEffect(() => {
    fetchStoreSettings().then((settings) => {
      setAddress(normalizeStoreInfo(settings.store).address);
    });
  }, []);

  return <span>{address}</span>;
}
