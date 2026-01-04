import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import Link from 'next/link';
import BurnButton from '../components/BurnButton';
import { MemoryService, IMemoryEntry } from '../services/memory-service';

export const dynamic = 'force-dynamic';

export default async function MemoryPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const cookieStore = cookies();
  
  // 1. Identity Resolution
  let userId = cookieStore.get('userId')?.value;
  if (!userId && searchParams?.userId) {
    userId = Array.isArray(searchParams.userId) ? searchParams.userId[0] : searchParams.userId;
  }
  if (!userId) redirect('/');

  let allMemories: IMemoryEntry[] = [];
  let errorState = false;

  try {
    // ✅ MODIFIED: Fetch ONLY Private History (Facts) - No Summaries/Lore
    const privateMemories = await MemoryService.getByUserId(userId);

    // Sort by newest first
    allMemories = [...privateMemories].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  } catch (error) {
    console.error('[CRITICAL] Ledger Fetch Failure:', error);
    errorState = true;
  }

  // --- SERVER ACTIONS ---
  async function remove(formData: FormData) {
    'use server';
    const id = formData.get('id') as string;
    const currentUid = (formData.get('userId') as string) || cookies().get('userId')?.value;
    
    // Security: Only allow deletion if we have a valid user ID
    if (currentUid && id) {
      try {
        await MemoryService.deleteMemory(id, currentUid);
        revalidatePath('/memories');
      } catch (e) {
        console.error('[Action] Remove Error:', e);
      }
    }
  }

  async function clearAll(formData: FormData) {
    'use server';
    const currentUid = (formData.get('userId') as string) || cookies().get('userId')?.value;
    if (currentUid) {
      try {
        await MemoryService.deleteAllMemories(currentUid);
        revalidatePath('/memories');
      } catch (e) {
        console.error('[Action] ClearAll Error:', e);
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#f3e5ab] text-amber-950 font-serif p-8 relative">
      <div className="max-w-4xl mx-auto relative z-10">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end border-b-4 border-double border-amber-900/30 pb-6 mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-black uppercase tracking-tighter text-red-900 drop-shadow-sm">
              Sir Jeff&apos;s Mind
            </h1>
            <p className="italic text-amber-800">The fading echoes and persistent whispers of your journey.</p>
          </div>
          {/* Helper link to pass ID back to home */}
          <Link href={`/?userId=${userId}`} className="text-xs font-bold uppercase tracking-widest border-2 border-amber-900/20 px-4 py-2 hover:bg-amber-900/5 transition-all">
            ← Return to Court
          </Link>
        </header>
        
        {errorState && (
          <div className="bg-red-900/10 border-2 border-red-900/20 p-6 rounded-lg mb-8 text-center">
            <p className="text-red-900 font-bold italic">
              &quot;The archives are sealed. Sir Jeff cannot read the parchment.&quot;
            </p>
          </div>
        )}

        {!errorState && (
          <>
            <div className="grid gap-6">
              {allMemories.length === 0 && (
                <div className="text-center py-32 opacity-40">
                  <p className="text-6xl mb-4">🧠</p>
                  <p>His mind is a blank.</p>
                </div>
              )}

              {allMemories.map((m) => {
                return (
                  <div key={m.id} className="border-r-4 border-b-4 p-6 shadow-md flex justify-between items-center group relative overflow-hidden bg-[#fffdf0] border-amber-900/10">
                    <div className="flex-1 pr-8">
                       <div className="flex items-center gap-3 mb-2">
                         <span className="text-[10px] font-black uppercase tracking-widest bg-amber-900/10 px-2 py-0.5 rounded text-amber-900 border border-amber-900/5">
                           {m.kind}
                         </span>
                         <span className="text-[10px] font-bold text-amber-900/40 uppercase tracking-widest">
                           {new Date(m.createdAt).toLocaleDateString()}
                         </span>
                       </div>
                       <p className="text-lg leading-relaxed italic text-amber-950/90">
                         &ldquo;{m.content}&rdquo;
                       </p>
                    </div>

                    <form action={remove}>
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="userId" value={userId} />
                      <button type="submit" className="text-amber-900/30 hover:text-red-700 transition-colors text-[10px] uppercase font-black tracking-widest p-2">
                        Forget
                      </button>
                    </form>
                  </div>
                );
              })}
            </div>
            
            {/* Burn Button only burns private records */}
            <div className="flex justify-end mt-12 opacity-50 hover:opacity-100 transition-opacity">
               <form action={clearAll}>
                 <input type="hidden" name="userId" value={userId} />
                 <BurnButton label="🔥 Burn My Records" />
               </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}