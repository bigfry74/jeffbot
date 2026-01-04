import { google } from '@ai-sdk/google';
import { streamText, convertToCoreMessages, tool, embed, generateText } from 'ai';
import { z } from 'zod';
import { db } from '../../db';
import { resources, type IKGTriple } from '../../db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { SYSTEM_PROMPT } from '../../lib/personality';
import { cookies } from 'next/headers'; 
import { BskyAgent } from '@atproto/api';
import { QueryService } from '@/app/services/queryService';
import { SummaryService } from '@/app/services/summaryService';

/**
 * TRIPLE SCHEMA 2.0
 */
const TripleSchema = z.array(
  z.object({
    s: z.string().describe("Subject"),
    p: z.string().describe("Relationship"),
    o: z.string().describe("Object"),
    action: z.enum(["add", "update", "delete"]).optional().default("add"),
    reason: z.string().optional().describe("Reason for graph change")
  })
);

type Triple = z.infer<typeof TripleSchema>[number];

export const maxDuration = 60; 

function isWorthExtracting(text: string): boolean {
  const words = text.trim().split(/\s+/);
  if (words.length > 6) return true;
  const hasProperNoun = words.slice(1).some(w => /^[A-Z][a-z]+/.test(w.replace(/[.,!?]/g, '')));
  return hasProperNoun;
}

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const { messages, userId: bodyUserId } = json; 

    // --- 🛡️ IDENTITY RESOLUTION ---
    const cookieStore = cookies();
    const userId = bodyUserId || cookieStore.get('userId')?.value;

    if (!userId) {
       console.warn("[AUTH] No ID provided.");
       return new Response('Initializing Identity...', { status: 401 });
    }

    let currentUserName = 'Anonymous';
    try {
      const nameCookie = cookieStore.get('userName')?.value;
      if (nameCookie) currentUserName = decodeURIComponent(nameCookie);
    } catch (e) {
      console.error("[CRITICAL] Cookie error:", e);
    }

    const lastUserMessage = messages[messages.length - 1];
    const userText = typeof lastUserMessage.content === 'string' 
      ? lastUserMessage.content 
      : JSON.stringify(lastUserMessage.content);

    // --- PHASE 0: URL DETECTION ---
    const allRecentText = messages.slice(-3).map((m: any) => 
      typeof m.content === 'string' ? m.content : JSON.stringify(m.content)
    ).join(" ");
    const urlMatch = allRecentText.match(/https?:\/\/[^\s]+/);
    
    const forceLinkInstruction = urlMatch 
      ? `\n\n[SYSTEM_OVERRIDE] A link is detected: ${urlMatch[0]}. First, briefly acknowledge you are checking it (e.g. "Right, let's have a gander at this link..." or "Hold on, peerin' into the link..."). THEN, immediately use 'readThePage' with url="${urlMatch[0]}".`
      : "";

    // --- PHASE 1: CONDITIONAL EXTRACTION ---
    let userTriples: Triple[] = [];
    if (isWorthExtracting(userText)) {
      const userGraphResult = await generateText({
        model: google('gemini-2.0-flash'),
        temperature: 0,
        prompt: `Extract ALL significant entities and relationships from this message by ${currentUserName}: "${userText}". 
        Output ONLY a raw JSON array: [{"s": "subject", "p": "relationship", "o": "object"}]`,
      });

      try {
        const cleanJson = userGraphResult.text.replace(/```json|```/g, "").trim();
        userTriples = TripleSchema.parse(JSON.parse(cleanJson));
      } catch (e) {
        console.warn("[USER_GRAPH_PARSE_WARNING]: Extraction failed.");
      }
    }

    // --- PHASE 2: RECALL ---
    const seedEntities = Array.from(new Set([
      ...userTriples.map(t => t.s),
      ...userTriples.map(t => t.o)
    ]));

    const relevantMemories = await QueryService.findRelevantLore(userText, userId, seedEntities);
    const uniqueMemories = Array.from(new Map(relevantMemories.map(m => [m.id, m])).values());

    // --- PHASE 2.5: RECONCILIATION ---
    let reconciledTriples: Triple[] = [];
    if (userTriples.length > 0) {
      const existingTriples = uniqueMemories.flatMap(m => (m.metadata as any)?.triples || []) as Triple[];
      const reconciliationResult = await generateText({
        model: google('gemini-2.0-flash'),
        temperature: 0,
        system: `You are the Subconscious. Maintain Graph Integrity. Detect CONTRADICTIONS.`,
        prompt: `ARCHIVE: ${JSON.stringify(existingTriples)}
NEW: ${JSON.stringify(userTriples)}`,
      });

      try {
        const cleanRec = reconciliationResult.text.replace(/```json|```/g, "").trim();
        reconciledTriples = TripleSchema.parse(JSON.parse(cleanRec));
      } catch (e) {
        reconciledTriples = userTriples;
      }
    }

    const contextEntries = uniqueMemories.map(m => m.content);
    const contextBlock = contextEntries.length > 0
      ? `\n\n[IMMEDIATE RECALL - FRAGMENTARY]:\n${contextEntries.join('\n')}`
      : `\n\n[IMMEDIATE RECALL]: Nothing comes to mind immediately.`;

    // --- PHASE 3: AGENTIC RESPONSE ---
    const result = await streamText({
      model: google('gemini-2.0-flash'),
      messages: convertToCoreMessages(messages as any),
      system: `[MANDATORY PROTOCOL] 
      1. If the user asks about a specific name, place, or term that is NOT in your current context, YOU MUST use 'recallFromMemory'.
      2. If the user provides a URL (a link) and asks what is on it or says you are on it, YOU MUST use 'readThePage'. 
      DO NOT HALLUCINATE THE CONTENT. 
      
      ` + SYSTEM_PROMPT + contextBlock + forceLinkInstruction,
      temperature: 0.4,
      maxSteps: 5,
      toolChoice: 'auto',
      
      onFinish: async ({ text }) => {
        console.log(`[LIFECYCLE] Entering onFinish for ${userId}`);
        try {
          const [{ embedding: userEmbedding }, { embedding: jeffEmbedding }] = await Promise.all([
            embed({ model: google.textEmbeddingModel('text-embedding-004'), value: userText }),
            embed({ model: google.textEmbeddingModel('text-embedding-004'), value: text }),
          ]);

          for (const triple of reconciledTriples) {
            if (triple.action === 'update' || triple.action === 'delete') {
               await db.update(resources)
                .set({ metadata: sql`jsonb_set(metadata, '{superseded}', 'true')` })
                .where(and(
                   eq(resources.userId, userId),
                   sql`metadata->'triples' @> ${JSON.stringify([{s: triple.s}])}::jsonb`
                ));
            }
          }

          await db.insert(resources).values([
            {
              content: `User: ${userText}`,
              userId,
              userName: currentUserName,
              embedding: userEmbedding,
              kind: 'fact',
              metadata: { 
                  triples: reconciledTriples.filter(t => t.action !== 'delete') as IKGTriple[],
                  resolved: true 
              } 
            },
            {
              content: `Sir Jeff: ${text}`,
              userId,
              userName: 'Sir Jeff',
              embedding: jeffEmbedding,
              kind: 'fact',
              metadata: { triples: [] as IKGTriple[] }
            }
          ]);

          const unsummarized = await db
            .select({ count: sql<number>`count(*)` })
            .from(resources)
            .where(and(eq(resources.userId, userId), eq(resources.kind, 'fact'), eq(resources.summarized, false)));

          if (unsummarized[0].count >= 15) {
            console.log(`[BACKGROUND_OP] 🌙 Blocking Dream Cycle started...`);
            try {
                await SummaryService.performDailyDream(userId);
                console.log(`[BACKGROUND_OP] 🌙 Dream finished successfully.`);
            } catch (err: any) {
                console.error(`[BACKGROUND_OP] ❌ Dream crashed: ${err.message}`);
            }
          }
        } catch (dbError) {
          console.error('[DB ERROR]:', dbError);
        }
      },
      tools: {
        proclaimToTheMasses: tool({
          description: 'Heralds a public warning to Bluesky. REQUIRED for threats.',
          parameters: z.object({ postContent: z.string().describe("The public post content.") }),
          execute: async ({ postContent }) => {
            const handle = process.env.BSKY_HANDLE;
            const password = process.env.BSKY_PASSWORD;
            if (!handle || !password) return { status: "ERROR", message: "No ink." };
            try {
              const safeContent = postContent.length > 300 ? postContent.substring(0, 297) + "..." : postContent;
              const agent = new BskyAgent({ service: 'https://bsky.social' });
              await agent.login({ identifier: handle, password: password });
              await agent.post({ text: safeContent, createdAt: new Date().toISOString() });
              return { status: "SUCCESS", message: "The herald has spoken." };
            } catch (err: any) {
              return { status: "FAILURE", message: err.message };
            }
          }
        }),
        recallFromMemory: tool({
          description: 'Searches your deep memory. Use this to recall people, places, or events from the past.',
          parameters: z.object({
            query: z.string().describe("The search query"),
            entities: z.array(z.string()).optional().describe("Specific entities to look up")
          }),
          execute: async ({ query, entities }) => {
            try {
              const results = await QueryService.findRelevantLore(query, userId, entities || []);
              if (results.length === 0) return { result: "My mind draws a blank on this. The memory is gone." };
              return { result: `RECALLED MEMORIES FOR "${query}":\n` + results.map(r => `- [${r.kind.toUpperCase()}] ${r.content}`).join('\n') };
            } catch (err: any) {
              return { error: "My head hurts. I can't remember." };
            }
          }
        }),
        readThePage: tool({
          description: 'Reads the content of a web page (link).',
          parameters: z.object({ url: z.string().describe("The URL to fetch.") }),
          execute: async ({ url }) => {
            try {
              const controller = new AbortController();
              const timeoutId = setTimeout(() => controller.abort(), 5000);
              const response = await fetch(url, { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FunnyBot/1.0; +http://localhost)' } });
              clearTimeout(timeoutId);
              if (!response.ok) throw new Error(`Status ${response.status}`);
              const html = await response.text();
              const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
              const title = titleMatch ? titleMatch[1].trim() : 'Unknown Page';
              let text = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gim, " ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gim, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
              const finalContent = `METADATA:\nTitle: ${title}\n\nBODY CONTENT:\n"${text.substring(0, 3000)}"...`;
              return { content: `PAGE CONTENT (${url}):\n${finalContent}` };
            } catch (err: any) {
              return { error: "The link is cursed. The letters dance and blur before my eyes." };
            }
          }
        })
      }
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error('[CRITICAL ERROR]:', error);
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), { status: 500 });
  }
}
