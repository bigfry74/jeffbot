# Sir Jeff of Kirkby: Project Context (Updated 2026-01-03)

## 1. Project Overview
A medieval-themed AI travel companion and memory management system.
- **Tech Stack**: Next.js 14.2+ (App Router), TypeScript, Tailwind CSS, Drizzle ORM, PostgreSQL with `pgvector`.
- **Primary Persona**: **Sir Jeff**, a Knight of the Kirkby Skip.
- **Social Integration**: Automatic "proclamations" to **Bluesky** via the AT Protocol (Agent).
- **Core Engine**: Gemini 1.5 Flash (Chat & Embeddings).

## 2. Architectural Principles
- **Strict Typing**: Use TypeScript for all components and services. **Avoid `any`**.
- **No Shortcuts**: Provide full, functional files. Never use `// ... rest of code` placeholders.
- **Identity Management**: Users are identified via a `userId` (UUID) and `userName` stored in browser cookies.
- **Service Layering**: Separate concerns into `QueryService` (Read), `SummaryService` (Write/Synthesize), and `route.ts` (Orchestrator).
- **Lifecycle Management**: Critical background tasks must be `awaited` inside `onFinish` to prevent Docker/VPS process pruning.

## 3. Database Schema (`resources` table)
| TS Property | DB Column | Type | Description |
| :--- | :--- | :--- | :--- |
| `id` | `id` | `uuid` | Primary Key (Random UUID) |
| `content` | `content` | `text` | The raw text of the memory |
| `userId` | `user_id` | `text` | Owner of the memory |
| `userName` | `user_name` | `varchar` | Display name of the traveler |
| `kind` | `kind` | `varchar` | 'fact', 'summary', 'system', or 'whisper' |
| `summarized` | `summarized` | `boolean` | **Flag:** True if record has been processed into a summary |
| `metadata` | `metadata` | `jsonb` | Stores `triples` (Graph), `sourceCount` (Summary), etc. |
| `embedding` | `embedding` | `vector(768)` | AI vector for semantic search |
| `createdAt` | `created_at` | `timestamptz` | Audit log with timezone alignment |

## 4. Feature Logic & Memory Pipeline

### A. Subconscious Lore (Database-Driven Identity)
- **Architecture**: Core facts (Origin Story, Nemeses, Geography) are stored in the database (`PUBLIC_REALM`) rather than the `SYSTEM_PROMPT`.
- **Purpose**: Minimizes token usage and keeps the personality file focused on "Voice" and "Dialect".
- **Retrieval**: Jeff "remembers" his past dynamically via `recallFromMemory` based on conversational relevance.

### B. The "Heuristic Guard" (Optimization)
- **Purpose**: Prevents expensive LLM extraction calls for low-density messages ("Hi", "lol").
- **Logic**: 
  - IF `wordCount < 3` AND `noKeywords`: **SKIP** Extraction.
  - IF `wordCount >= 3` OR `hasKeyword` (Templar, Kirkby, etc.): **TRIGGER** Extraction.

### C. The "Dream State" (Auto-Summarization)
- **Trigger**: **Database-Driven**.
  - Logic: `SELECT count(*) FROM resources WHERE kind='fact' AND summarized=false`.
  - Threshold: **>= 15 Unsummarized Facts**.
- **Execution**: 
  - Occurs **Blocking** inside the `onFinish` block of `route.ts`.
  - **Must be `awaited`** to ensure the VPS does not kill the process before the summary is written.
  - Converts 15+ "Facts" into 1 "Summary" (Lossy Compression).

### D. Social Proclamations (Pure Agency Model)
- **Mechanism**: Executed via Vercel AI SDK `tools` definition (`proclaimToTheMasses`).
- **Logic**: **Pure Autonomy**. Jeff decides for himself when to post based on his character impulse. No hardcoded tripwires or keyword forced-triggers.
- **Constraints**: 
  - Posts truncated to **300 chars**.
  - Strictly **Silent Execution** (No code syntax like `print()` or `default_api` in dialogue).

### E. Vision System (Path D)
- **Capability**: Processes image attachments (1 image per message limit).
- **Instruction**: Toned-down "Evidence" model. Jeff describes exactly what he sees through his eyes without scripted forced-triggers.
- **Preview**: Frontend includes a medieval sepia-filtered preview for "Surveillance Locked."

### F. Leakage Shield (Safety)
- **Frontend Layer**: Regex-based shield in `ChatMessage` detects and strips hallucinated tool calls (e.g., `print(default_api...)`).
- **Persona Layer**: Strict `SYSTEM_PROMPT` constraints forbidding code, syntax, and tool narration.

### G. Memory Retrieval (Recall Tool)
- **Mechanism**: Executed via `recallFromMemory` tool.
- **Function**: Performs hybrid semantic and graph-based search via `QueryService`.
- **Threshold**: Semantic similarity threshold set to **0.35** to ensure robust recall of cross-user Village Lore.
- **Constraint**: Must be triggered if user asks about entities not in immediate context.

## 5. Deployment Context (Hardened VPS)
- **Host**: Ubuntu VPS via Docker Compose.
- **Lifecycle**: Node.js runtime inside Docker aggressively prunes un-awaited promises.
- **Essential Config**: 
  - `export const maxDuration = 60;` (in `route.ts`) to allow time for "Dreaming".
  - **Restart Policy**: `restart: always` in `docker-compose.yml`.

### E. Visual Integrity & Build Safety (CRITICAL)
- **Tailwind Configuration**: MUST use `tailwind.config.js` (CommonJS). DO NOT use `.ts` for Tailwind config as it can fail to scan content in standalone Docker builds, resulting in a "Black Screen" failure.
- **Global Styles**: Keep `app/globals.css` minimal (Tailwind directives only). Avoid hardcoding `body` backgrounds that override themed utility classes.
- **Clean Rebuilds**: If layouts appear "mangled" or "black," immediately:
  1. `rm -rf .next standalone node_modules package-lock.json`
  2. `docker compose build --no-cache`
  3. `docker compose up -d`

## 6. Coding Standards
- **Naming**: Database (`snake_case`) vs TypeScript (`camelCase`).
- **Error Handling**: 
  - Use `try/catch` boundaries around **every** external service call (Gemini, DB, Bluesky).
  - Use **Tracer Logs** (`[LIFECYCLE]`, `[DREAM_CHECK]`) to verify background execution.
- **Security**: 
  - Validate `userId` from cookies before any DB operation.
  - Sanitize all LLM JSON outputs using `Zod` schemas before insertion.