import { db } from '../db';
import { resources, MemoryKind } from '../db/schema';
import { eq, desc, and, or, InferSelectModel } from 'drizzle-orm';
import { BskyAgent } from '@atproto/api';

/**
 * Interface for Memory records, decoupled from the DB schema.
 */
export interface IMemoryEntry {
  id: string;
  userId: string;
  userName?: string | null;
  content: string;
  kind: string;
  createdAt: Date;
  updatedAt: Date | null;
  metadata?: Record<string, any> | null;
}

type ResourceSelect = InferSelectModel<typeof resources>;

// The ID used for shared/public knowledge
const GLOBAL_USER_ID = 'PUBLIC_REALM';

/**
 * Service for Sir Jeff's Memory & Social Proclamations.
 */
export const MemoryService = {
  
  /**
   * Scribes a new deed to the Ledger and proclaims it on Bluesky.
   */
  async createMemory(data: {
    userId: string;
    userName: string;
    content: string;
    kind: MemoryKind;
    embedding: number[];
  }): Promise<void> {
    try {
      // 1. Database Persistence
      await db.insert(resources).values({
        userId: data.userId,
        userName: data.userName,
        content: data.content,
        kind: data.kind,
        embedding: data.embedding,
      });

      // 2. Bluesky Integration
      try {
        if (!process.env.BSKY_HANDLE || !process.env.BSKY_PASSWORD) {
          throw new Error('Missing Bluesky credentials in environment.'); // Fail silently in prod usually, but good for logs
        }

        const agent = new BskyAgent({ service: 'https://bsky.social' });
        
        await agent.login({
          identifier: process.env.BSKY_HANDLE,
          password: process.env.BSKY_PASSWORD,
        });

        // Determine if this is a personal deed or a public proclamation
        const isPublic = data.userId === GLOBAL_USER_ID;
        const postText = isPublic
          ? `📜 HEAR YE! A Proclamation to the Village: "${data.content}"`
          : `Sir Jeff records a new deed for ${data.userName}: "${data.content}"`;

        await agent.post({
          text: postText,
          createdAt: new Date().toISOString(),
        });
        
        console.info(`[Bluesky] Successfully proclaimed deed for ${data.userName}`);
      } catch (bskyError: any) {
        console.error('[Bluesky] Social Proclamation Failed:', bskyError.message || bskyError);
      }

    } catch (error) {
      console.error('[DATABASE_INSERT_ERROR]:', error);
      throw new Error('Sir Jeff failed to remember this deed.');
    }
  },

  /**
   * Retrieves PRIVATE memories for a specific traveler.
   * This is the "User Experience" layer (System A).
   */
  async getByUserId(userId: string): Promise<IMemoryEntry[]> {
    try {
      const records: ResourceSelect[] = await db
        .select()
        .from(resources)
        .where(and(
          eq(resources.userId, userId),
          eq(resources.kind, 'fact') // Usually we only want raw facts in the list
        ))
        .orderBy(desc(resources.createdAt));

      return records.map(this.mapToInterface);
    } catch (error) {
      console.error('[DATABASE_ERROR]:', error);
      throw new Error('His mind is currently clouded.');
    }
  },

  /**
   * Retrieves SHARED "Village Lore".
   * Fetches entries marked as PUBLIC_REALM or 'summary' types.
   */
  async getVillageLore(): Promise<IMemoryEntry[]> {
    try {
      const records = await db
        .select()
        .from(resources)
        .where(or(
          eq(resources.userId, GLOBAL_USER_ID),
          eq(resources.kind, 'summary') // Assuming summaries are generally shareable lore
        ))
        .orderBy(desc(resources.createdAt))
        .limit(20);

      return records.map(this.mapToInterface);
    } catch (error) {
      console.error('[DATABASE_LORE_ERROR]:', error);
      return []; // Return empty array rather than crashing the page
    }
  },

  /**
   * Retrieves the raw "Brain State" for the Cortex View (System B).
   * Separates Long-Term (Summaries) from Short-Term (Facts) globally.
   */
  async getCortexState() {
    try {
      const longTerm = await db
        .select()
        .from(resources)
        .where(eq(resources.kind, 'summary'))
        .orderBy(desc(resources.createdAt));

      const shortTerm = await db
        .select()
        .from(resources)
        .where(and(
          eq(resources.kind, 'fact'),
          eq(resources.summarized, false)
        ))
        .orderBy(desc(resources.createdAt));

      return { longTerm, shortTerm };
    } catch (error) {
      console.error('[CORTEX_FETCH_ERROR]', error);
      throw new Error('Failed to scan neural pathways.');
    }
  },

  /**
   * Deletes a specific memory.
   * SECURITY: userId is passed to ensure users can only delete THEIR OWN records.
   */
  async deleteMemory(id: string, userId: string): Promise<void> {
    try {
      await db.delete(resources).where(
        and(eq(resources.id, id), eq(resources.userId, userId))
      );
    } catch (error) {
      console.error('[DATABASE_DELETE_ERROR]:', error);
      throw new Error('Failed to forget that memory.');
    }
  },

  async deleteAllMemories(userId: string): Promise<void> {
    try {
      await db.delete(resources).where(eq(resources.userId, userId));
    } catch (error) {
      console.error('[DATABASE_WIPE_ERROR]:', error);
      throw new Error('Sir Jeff refuses to wipe his mind at this time.');
    }
  },

  // Helper to keep mapping consistent and DRY
  mapToInterface(record: ResourceSelect): IMemoryEntry {
    return {
      id: record.id,
      userId: record.userId,
      userName: record.userName,
      content: record.content,
      kind: record.kind ?? 'fact',
      createdAt: record.createdAt,
      updatedAt: record.updatedAt ?? null,
      metadata: record.metadata ?? null,
    };
  }
};