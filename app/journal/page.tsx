import { cookies } from 'next/headers';
// ✅ Import the Service, not the DB directly
import { MemoryService } from '../services/memory-service'; 

export const dynamic = 'force-dynamic';

export default async function JournalPage() {
  // ✅ USE SERVICE LAYER: Clean separation of concerns
  let loreEntries: any[] = [];
  let shortTermEntries: any[] = [];
  
  try {
    const cortexState = await MemoryService.getCortexState();
    loreEntries = cortexState.longTerm;
    shortTermEntries = cortexState.shortTerm;
  } catch (error) {
    return <div className="p-10 text-red-500 font-mono">⚠️ CORTEX ERROR: Failed to scan memory banks.</div>;
  }

  return (
    <div className="min-h-screen bg-neutral-900 text-green-400 font-mono p-8 selection:bg-green-900">
      <header className="mb-12 border-b border-green-800 pb-4">
        <h1 className="text-3xl font-bold mb-2">🧠 SIR JEFF'S CORTEX</h1>
        <p className="text-sm opacity-70">
          Status: <span className="text-green-300 animate-pulse">GLOBAL CORTEX ONLINE</span>
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        
        {/* LEFT COLUMN: LONG-TERM LORE */}
        <section>
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
            <span>📚 LONG-TERM LORE</span>
            <span className="text-xs bg-green-900 px-2 py-1 rounded-full text-green-200">
              {loreEntries.length} Records
            </span>
          </h2>
          
          <div className="space-y-8">
            {loreEntries.map((entry) => (
              <div key={entry.id} className="border border-green-800 bg-neutral-950 p-6 rounded-lg hover:border-green-500 transition-colors">
                <div className="text-xs text-green-600 mb-2 uppercase tracking-wider">
                  {new Date(entry.createdAt).toLocaleString()}
                </div>
                <div className="prose prose-invert prose-green max-w-none mb-4">
                  <p>{entry.content.replace('Lore Summary:', '')}</p>
                </div>
                
                {/* Visualizing the Graph Nodes */}
                {(entry.metadata as any)?.triples?.length > 0 && (
                  <div className="mt-4 bg-black/50 p-4 rounded border border-green-900/50">
                    <h4 className="text-xs font-bold text-green-500 mb-2 uppercase">Graph Connections:</h4>
                    <div className="flex flex-wrap gap-2">
                      {(entry.metadata as any).triples.map((t: any, idx: number) => (
                        <span key={idx} className="text-xs bg-green-900/30 text-green-300 px-2 py-1 rounded border border-green-800">
                          {t.s} → <span className="opacity-50">{t.p}</span> → {t.o}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
            {loreEntries.length === 0 && (
              <p className="opacity-50 italic">The archives are empty. Jeff has not dreamed yet.</p>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: SHORT-TERM RAM */}
        <section>
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
            <span>⚡ WORKING MEMORY (RAM)</span>
            <span className="text-xs bg-green-900 px-2 py-1 rounded-full text-green-200">
              System Load: {shortTermEntries.length}
            </span>
          </h2>

          <div className="space-y-3">
            {shortTermEntries.map((entry) => (
              <div key={entry.id} className="p-3 border-l-2 border-green-700 bg-neutral-800/30 text-sm">
                 <span className="text-green-500 font-bold mr-2">{entry.userName}:</span>
                 <span className="opacity-80">{entry.content}</span>
              </div>
            ))}
             {shortTermEntries.length === 0 && (
              <p className="opacity-50 italic">RAM is clear. Jeff's mind is quiet.</p>
            )}
          </div>
        </section>

      </div>
    </div>
  );
}