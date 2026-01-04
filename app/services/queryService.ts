import { db } from '../db';
import { resources, type IResourceMetadata } from '../db/schema';
import { cosineDistance, desc, gt, sql, eq, and, or, ilike } from 'drizzle-orm';
import { embed } from 'ai';
import { google } from '@ai-sdk/google';

// Define the return type for strict typing across methods
type ResourceResult = typeof resources.$inferSelect & {
  similarity?: number;
};

const GLOBAL_USER_ID = 'PUBLIC_REALM';

export const QueryService = {
  /**
   * 1. HYBRID RETRIEVAL (The "Detective" Upgrade)
   * Combines "Fuzzy" Vector Search with "Hard" Graph Traversal in a single efficient query.
   * Replaces the need for a standalone 'findSimilarMemories' in the main chat loop.
   */
  async findRelevantLore(queryText: string, userId: string, entities: string[] = []): Promise<ResourceResult[]> {
    // 1. Generate Embedding for the "Fuzzy" search
    const { embedding } = await embed({
      model: google.textEmbeddingModel('text-embedding-004'),
      value: queryText,
    });

    // 2. The Vector Query (The "Vibes")
    const similarity = sql<number>`1 - (${cosineDistance(resources.embedding, embedding)})`;
    
    // 3. The Graph Query (The "Hard Links")
    // Efficiently checks if the metadata->triples JSON array contains ANY of the provided entities
    const entityMatches = entities.length > 0
      ? sql`EXISTS (
          SELECT 1 FROM jsonb_array_elements(${resources.metadata}->'triples') as t
          WHERE t->>'s' IN ${entities} OR t->>'o' IN ${entities}
        )`
      : sql`false`;

    // 4. Combined Execution
    return await db
      .select({
        id: resources.id,
        content: resources.content,
        userId: resources.userId,
        userName: resources.userName,
        kind: resources.kind,
        summarized: resources.summarized,
        metadata: resources.metadata,
        embedding: resources.embedding,
        createdAt: resources.createdAt,
        updatedAt: resources.updatedAt,
        similarity, // Include score for debugging/ranking
      })
      .from(resources)
      .where(
        and(
          or(
            eq(resources.userId, userId),
            eq(resources.userId, GLOBAL_USER_ID)
          ),
          or(
            gt(similarity, 0.35), // Looser vector threshold for better recall
            entityMatches         // OR exact graph match
          )
        )
      )
      .orderBy(desc(similarity)) // Rank by relevance
      .limit(10); // Expanded context window
  },

  /**
   * 3. THE CONSPIRACY CRAWLER
   * Performs multi-hop traversal to find "friends of friends".
   * Optimized with Set checks to prevent infinite loops.
   */
  async crawlTheWeb(initialSubject: string, userId: string, depth = 2) {
    let foundResources: ResourceResult[] = [];
    let entitiesToVisit = [initialSubject];
    const visitedEntities = new Set<string>();

    for (let i = 0; i < depth; i++) {
      if (entitiesToVisit.length === 0) break;

      // Process strictly one layer at a time to manage memory
      const currentBatch = [...entitiesToVisit]; 
      entitiesToVisit = []; // Clear for next generation

      for (const currentSubject of currentBatch) {
        if (visitedEntities.has(currentSubject)) continue;
        visitedEntities.add(currentSubject);

        // Find records mentioning this entity
        const records = await db
          .select()
          .from(resources)
          .where(
            and(
              or(
                eq(resources.userId, userId),
                eq(resources.userId, GLOBAL_USER_ID)
              ),
              or(
                sql`${resources.metadata}->'triples' @> ${JSON.stringify([{ s: currentSubject }])}::jsonb`,
                sql`${resources.metadata}->'triples' @> ${JSON.stringify([{ o: currentSubject }])}::jsonb`
              )
            )
          );

        foundResources.push(...records);

        // Extract new objects/subjects from these records to visit in the next hop
        records.forEach(r => {
          const metadata = r.metadata as IResourceMetadata;
          if (metadata?.triples) {
            metadata.triples.forEach(t => {
              if (!visitedEntities.has(t.o)) entitiesToVisit.push(t.o);
              if (!visitedEntities.has(t.s)) entitiesToVisit.push(t.s);
            });
          }
        });
      }
    }

    // Return unique records only
    return Array.from(new Map(foundResources.map(r => [r.id, r])).values());
  },

  /**
   * 4. HYBRID AUDIT
   * Simple keyword search for debugging or manual recall tools.
   */
  async auditDeeds(keyword: string, userId: string, kind?: 'fact' | 'summary') {
    const filters = [
      or(
        eq(resources.userId, userId),
        eq(resources.userId, GLOBAL_USER_ID)
      ),
      ilike(resources.content, `%${keyword}%`)
    ];
    if (kind) filters.push(eq(resources.kind, kind));

    return await db
      .select()
      .from(resources)
      .where(and(...filters))
      .orderBy(desc(resources.createdAt));
  }
};