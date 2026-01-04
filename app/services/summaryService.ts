import { db } from '../db';
import { resources } from '../db/schema';
import { and, eq, desc, inArray } from 'drizzle-orm'; 
import { generateText, embed } from 'ai';
import { google } from '@ai-sdk/google';

const GLOBAL_USER_ID = 'PUBLIC_REALM';

/**
 * SummaryService: The engine for Sir Jeff's "Dream State."
 * It consolidates fragmented facts into long-term narrative summaries.
 */
export const SummaryService = {
  /**
   * Synthesizes unsummarized facts into a single 'summary' record.
   * UPGRADE: Now extracts Graph Triples to ensure the Crawler can traverse the new Lore.
   */
  async performDailyDream(userId: string) {
    console.log(`[DREAM_STATE] Commencing synthesis for user: ${userId}`);

    // 1. Fetch unsummarized facts
    const rawFacts = await db
      .select()
      .from(resources)
      .where(and(
         eq(resources.userId, userId),
         eq(resources.kind, 'fact'),
         eq(resources.summarized, false)
      ))
      .limit(30)
      .orderBy(desc(resources.createdAt));

    if (rawFacts.length < 5) {
      console.log(`[DREAM_STATE] Only ${rawFacts.length} facts found. Skipping dream.`);
      return null;
    }

    const factLog = rawFacts.map(f => `${f.userName}: ${f.content}`).join('\n');

    // --- LOGIC IMPROVEMENT: PRESERVE GRAPH TOPOLOGY ---
    // Extract existing high-fidelity triples captured during live chat to prevent "Dementia"
    const existingTriples = rawFacts.flatMap(f => (f.metadata as any)?.triples || []);
    const uniqueTriples = Array.from(new Set(existingTriples.map(t => JSON.stringify(t)))).map(s => JSON.parse(s));

    // 2. The Dreamer (Gemini) synthesizes the events AND extracts connections
    const { text: dreamJson } = await generateText({
      model: google('gemini-2.0-flash'),
      temperature: 0.2,
      // ✅ CHANGED: Output must be JSON with Triples
      system: `You are the Subconscious. Consolidate daily events into permanent Lore.
      
      INPUT DATA:
      1. RAW LOGS: The stream of conversation.
      2. KNOWN FACTS: Specific graph connections detected during the day.

      INSTRUCTIONS:
      - Summarize the narrative arc into a "summary".
      - MERGE the "KNOWN FACTS" into your final list of "triples". 
      - You may discard facts that were proven false in the logs, but PRESERVE specific details (Names, Places, Dates) from the Known Facts.
      - Output valid JSON only: { "summary": "string", "triples": [{"s": "Subject", "p": "Predicate", "o": "Object"}] }`,
      prompt: `KNOWN FACTS:\n${JSON.stringify(uniqueTriples, null, 2)}\n\nRAW LOGS:\n${factLog}`,
    });

    let dreamData;
    try {
      // Clean potential markdown formatting
      const cleanJson = dreamJson.replace(/```json|```/g, "").trim();
      dreamData = JSON.parse(cleanJson);
    } catch (e) {
      console.error("[DREAM_ERROR] Failed to parse dream JSON:", e);
      return null;
    }

    // 3. Embed the summary text
    const { embedding } = await embed({
      model: google.textEmbeddingModel('text-embedding-004'),
      value: dreamData.summary,
    });

    // 4. Transaction: Save Lore + Mark Old Facts
    try {
      return await db.transaction(async (tx) => {
        await tx.insert(resources).values({
          userId: GLOBAL_USER_ID, // <--- SAVED TO PUBLIC REALM (Village Lore)
          userName: 'Sir Jeff',
          content: `Lore Summary: ${dreamData.summary}`,
          kind: 'summary',
          embedding,
          metadata: { 
            importance: 10, 
            resolved: true,
            sourceCount: rawFacts.length,
            // ✅ CRITICAL: Save the triples so the Crawler can find this record later!
            triples: dreamData.triples 
          },
          summarized: true
        });

        // Mark processed
        const processedIds = rawFacts.map(f => f.id);
        await tx.update(resources)
          .set({ summarized: true })
          .where(inArray(resources.id, processedIds));

        console.log(`[DREAM_STATE] ✨ Synthesis Complete. Saved ${dreamData.triples.length} new graph connections.`);
        return dreamData.summary;
      });
    } catch (error) {
      console.error("[DREAM_STATE_ERROR]: Transaction failed.", error);
      throw error;
    }
  },

  /**
   * Helper to retrieve all summaries (Journal entries) for the UI.
   */
  async getJournalEntries(userId: string) {
    return await db
      .select()
      .from(resources)
      .where(
        and(
          eq(resources.userId, userId),
          eq(resources.kind, 'summary')
        )
      )
      .orderBy(desc(resources.createdAt));
  }
};