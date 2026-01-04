import { 
  pgTable, 
  text, 
  timestamp, 
  uuid, 
  index, 
  varchar, 
  jsonb, 
  vector,
  boolean // Added for summarized flag
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const memoryKindEnum = ["fact", "summary", "system", "whisper"] as const;
export type MemoryKind = (typeof memoryKindEnum)[number];

export interface IKGTriple {
  s: string; 
  p: string; 
  o: string; 
}

export interface IResourceMetadata {
  location?: string;
  importance?: number;
  mood?: string;
  sourceMessageId?: string;
  triples?: IKGTriple[]; 
  resolved?: boolean;   
  superseded?: boolean;
  sourceCount?: number; 
}

export const resources = pgTable("resources", {
  id: uuid("id").defaultRandom().primaryKey(),
  content: text("content").notNull(),
  userId: text("user_id").notNull(), 
  userName: varchar("user_name", { length: 100 }).default("Anonymous"),
  kind: varchar("kind", { length: 50 }).$type<MemoryKind>().default("fact").notNull(), 
  metadata: jsonb("metadata").$type<IResourceMetadata>().default({}),
  
  // PRINCIPAL ADDITION: The 'summarized' flag
  summarized: boolean("summarized").default(false).notNull(),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  
  embedding: vector("embedding", { dimensions: 768 }).notNull(),
}, (table) => ({
  userIdIdx: index("user_id_idx").on(table.userId),
  embeddingIndex: index("embedding_index").using(
    "hnsw",
    table.embedding.op("vector_cosine_ops")
  ),
}));