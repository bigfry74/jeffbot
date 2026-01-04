'use client';

import { useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

export function ClientAuthority() {
  useEffect(() => {
    // 1. THE VAULT: Check LocalStorage (This never expires)
    let masterId = localStorage.getItem('funny-bot-id');

    // 2. If you are new, create a permanent identity
    if (!masterId) {
      masterId = uuidv4();
      localStorage.setItem('funny-bot-id', masterId);
      console.log(`[AUTHORITY] 🆕 Minted new Master ID: ${masterId}`);
    } else {
      console.log(`[AUTHORITY] ✅ Found Master ID: ${masterId}`);
    }

    // 3. THE TRANSPORT: Force-sync to Cookie so Server Components can see it
    // We set path=/ explicitly to ensure global access
    document.cookie = `userId=${masterId}; path=/; max-age=31536000; SameSite=Lax`;
    
  }, []);

  return null; // Invisible component
}