import { NextResponse } from 'next/server';
import { QueryService } from '@/app/services/queryService';

// Force dynamic rendering so the query runs fresh every time
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  // 1. HARDCODED ID (Bypassing Auth for Diagnostic)
  // This matches the ID you were using in your logs:
  const userId = 'bfd65db2-bfd1-49e1-8f3f-bf6668daf7eb'; 
  
  // 2. Dynamic Node Selection (defaults to 'David Smiles' if no ?node= param)
  const { searchParams } = new URL(req.url);
  const startNode = searchParams.get('node') || 'David Smiles';

  try {
    console.log(`🔍 DIAGNOSTIC: Crawling from [${startNode}] for user [${userId}]`);
    
    // 3. Run the Crawler
    const results = await QueryService.crawlTheWeb(startNode, userId, 2);
    
    // 4. Return JSON
    return NextResponse.json({
      success: true,
      query: startNode,
      count: results.length,
      data: results.map(r => ({
        id: r.id,
        content: r.content,
        // Nuclear Type Fix (as any) to ensure build passes
        triples: (r.metadata as any)?.triples || []
      }))
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}