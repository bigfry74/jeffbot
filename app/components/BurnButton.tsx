'use client';

export default function BurnButton({ label }: { label: string }) {
  return (
    <button 
      type="submit"
      onClick={(e) => {
        const confirmed = window.confirm(
          'Art thou certain? This shall wipe every memory Sir Jeff holds regarding thy journey.'
        );
        if (!confirmed) {
          e.preventDefault();
        }
      }}
      className="bg-red-900/10 hover:bg-red-900 hover:text-white text-red-900 border border-red-900/30 px-4 py-2 text-xs uppercase font-bold transition-all shadow-sm"
    >
      {label}
    </button>
  );
}