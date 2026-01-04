'use client';

import { useState } from 'react';

export default function NameEntry({ onNameSet }: { onNameSet: (name: string) => void }) {
  const [name, setName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || isSubmitting) return;

    setIsSubmitting(true);

    // 1. Set the cookie with strict attributes
    // SameSite=Lax is important for Next.js Server Actions/Routes
    document.cookie = `userName=${encodeURIComponent(trimmedName)}; path=/; max-age=31536000; SameSite=Lax`;

    // 2. Small micro-task delay to ensure browser cookie store is updated
    await new Promise((resolve) => setTimeout(resolve, 100));

    // 3. Update parent state
    onNameSet(trimmedName);
  };

  return (
    <div className="fixed inset-0 bg-amber-950/90 backdrop-blur-md z-[100] flex items-center justify-center p-4">
      <div className="bg-[#f3e5ab] border-4 border-double border-amber-900/40 p-8 max-w-md w-full shadow-2xl text-center animate-in fade-in zoom-in duration-300">
        <h2 className="text-2xl font-bold text-red-900 mb-4 uppercase tracking-widest">Identify Thyself</h2>
        <p className="italic text-amber-900 mb-6">"Before we speak of secrets, traveler, by what name shall you be known in my records?"</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            autoFocus
            disabled={isSubmitting}
            className="w-full bg-[#fffdf0] border-2 border-amber-900/30 p-3 text-center focus:outline-none focus:border-red-900 italic text-lg text-amber-950 disabled:opacity-50"
            placeholder="Enter thy name..."
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button
            type="submit"
            disabled={isSubmitting || !name.trim()}
            className="w-full bg-red-900 text-amber-50 py-3 font-bold uppercase tracking-widest hover:bg-red-800 transition-all active:scale-95 disabled:bg-gray-400"
          >
            {isSubmitting ? 'Recording Identity...' : 'Declare Identity'}
          </button>
        </form>
      </div>
    </div>
  );
}