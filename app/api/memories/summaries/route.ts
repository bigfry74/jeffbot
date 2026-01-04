import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SummaryService } from '@/app/services/summaryService';

/**
 * POST /api/memories/summarize
 * Triggers the cognitive consolidation of Sir Jeff's memories.
 */
export async function POST() {
  try {
    const cookieStore = cookies();
    const userId = cookieStore.get('userId')?.value;

    if (!userId) {
      return NextResponse.json({ error: 'Traveler identity unknown.' }, { status: 401 });
    }

    // Trigger the Dream State synthesis
    const result = await SummaryService.performDailyDream(userId);

    if (!result) {
      return NextResponse.json({ 
        message: 'His mind is clear; no new memories needed consolidation.',
        summarized: false 
      });
    }

    return NextResponse.json({ 
      message: 'Sir Jeff has committed the day\'s rants to his deep memory.',
      summarized: true,
      summary: result
    });
  } catch (error) {
    console.error('[API_SUMMARIZE_ERROR]:', error);
    return NextResponse.json({ error: 'His mind failed to consolidate the dream.' }, { status: 500 });
  }
}