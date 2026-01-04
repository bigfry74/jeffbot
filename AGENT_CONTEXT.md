# Agent Context: Sir Jeff of Kirkby (Funny-Bot)

## 1. System Identity & Purpose
- **Project**: `funny-bot`
- **Persona**: Sir Jeff, a paranoid, delusional Templar Knight from Kirkby, Liverpool.
- **Core Function**: AI Travel Companion & Memory System.
- **External Output**: Bluesky (AT Protocol) via `proclaimToTheMasses`.

## 2. Technical Architecture
- **Framework**: Next.js 14.2+ (App Router).
- **Database**: PostgreSQL + `pgvector` (via Drizzle ORM).
- **AI Provider**: Google Gemini 1.5 Flash (Chat) & `text-embedding-004` (Embeddings).
- **State Management**: Cookie-based Identity (`userId`, `userName`).

## 3. Key Components Analyzed

### A. The Cortex (`app/api/chat/route.ts`)
- **Orchestrator**: Handles chat requests, graph extraction, and response generation.
- **Vision**: Integrated **Gemini Vision** support (1-image limit). Jeff describes "Evidence" through a paranoid lens.
- **Agency**: Restore **Pure Autonomy** for tools. Jeff decides when to post based on character impulse. No deterministic tripwires.
- **Memory Pipeline**:
  1. **Extraction**: Gemini 2.0 Flash extracts entities/triples if text density is sufficient.
  2. **Reconciliation**: Merges new triples with existing graph data.
  3. **Recall**: Fetches relevant memories (`QueryService`).
  4. **Generation**: Streams response with **Lean SYSTEM_PROMPT** (Lore moved to Subconscious).
  5. **Persistence**: Saves User & Jeff messages + Embeddings.
  6. **Dreaming**: Triggers `SummaryService.performDailyDream` if >15 unsummarized facts exist.

### B. The Memory Store (`app/db/schema.ts`)
- **Architecture**: Core lore (Origin, Nemeses, Geography) is seeded in `PUBLIC_REALM`.
- **Table**: `resources`
- **Key Columns**:
  - `kind`: 'fact' | 'summary' | 'system' | 'whisper'
  - `summarized`: Boolean flag for the dream cycle.
  - `metadata`: JSONB for Knowledge Graph (`triples`).
  - `embedding`: 768-dim vector.

### C. The Voice (`app/lib/personality.ts`)
- **Focus**: **Voice & Dialect Only**. Specific facts are retrieved from the database.
- **Tone**: Aggressive, paranoid, Scouse dialect ("divvy", "sound", "la").
- **Hardenened Protocol**: 
  - **Leakage Shield**: Regex-based frontend protection + strict prompt constraints to suppress code/syntax leakage.
  - **Silent Execution**: Mandates background tool usage with no narrative meta-text.

### D. Services
- **MemoryService**: CRUD operations for memories, social proclamations (Bluesky).
- **QueryService**: Semantic search (Threshold: 0.35) & graph traversal.
- **SummaryService**: "Dream" logic (consolidating facts into public Village Lore).

## 4. Operational Notes
- **Deployment**: Dockerized on Ubuntu VPS.
- **Visuals**: Stable medieval parchment theme. MUST use `tailwind.config.js` (not `.ts`) for builds.
- **UI**: Added "Evidence" (📸) button with "Surveillance Locked" sepia preview.
- **Process Management**: Critical background tasks (Dreaming) must be awaited in `onFinish`.
- **Tools**: `proclaimToTheMasses` (Bluesky post), `recallFromMemory` (RAG search), `readThePage` (URL vision).

## 5. Major Mistakes (NEVER REPEAT)
- **Layout Mangling (2026-01-03)**:
  - **Mistake**: Overwriting `tailwind.config.ts` and `globals.css` with generic templates and failing to purge stale `.next` host artifacts.
  - **Result**: "All black screen" production failure where no themed styles were generated.
  - **Fix**: Use `tailwind.config.js` instead of `.ts`, keep `globals.css` minimal, and always run a `no-cache` build after wiping the host cache.

## 6. Best Practices (Learned 2026-01-03)
- **Memory Thresholding**: Always use a similarity threshold of **0.35** for cross-user Village Lore recall. Higher values (0.45+) lead to "amnesia" for shared summaries.
- **Background Tasks**: Never use detached promises in API routes. Always `await` service calls (like Dreaming) inside `onFinish` to prevent Docker process pruning.
- **Terminology**: Stick to "Mind", "Memory", and "Recall". Avoid "Ledger", "Chronicles", and "Parchment" to maintain persona immersion.
- **Agency**: Trust the persona. Simplified instructions like "post whenever you feel like it" often yield more human-like results than complex keyword-based tripwires.
- **Leakage Prevention**: Use a double-layer (Frontend Regex + Backend Prompt) to prevent internal tool syntax from reaching the user.

## 7. Future Research & Development (Pending)
- **Visual Lore Seeding**: Populate the database with high-fidelity descriptions of key figures (Jeff, Grimace, Smiles) to enable consistent face recognition.
- **Tripartite Brain Model**: Architect a dynamic "Mental Mixer" using Id (Panic), Ego (Scouse/Bungalow), and Superego (Knightly Honor).
  - *Core Concept*: The Ego must have "Gravity & Dampening" to prevent Jeff from becoming a caricature. The Ego absorbs and filters pressure from the other two voices to maintain persona integrity.
  - *Status*: Needs extensive logical refinement before implementation.

## 8. Current State
- **Date**: 2026-01-03
- **Status**: Visuals restored. Terminology updated. Lore separated from Persona. Pure Agency restored. Vision (1-image) and Leakage Shield implemented. System verified stable through 20-message stress test.
