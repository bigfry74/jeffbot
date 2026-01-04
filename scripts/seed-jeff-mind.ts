import postgres from 'postgres';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * SEED JEFF'S MIND (Subconscious Lore)
 * 
 * This script populates the 'PUBLIC_REALM' with the core lore of Sir Jeff.
 */

const GLOBAL_USER_ID = 'PUBLIC_REALM';
const databaseUrl = process.env.DATABASE_URL || 'postgres://jeff:password123@localhost:5432/jeff_memory';
const sql = postgres(databaseUrl);

const lore = [
  {
    content: "THE AWAKENING (2017): Sir Jeff found the Holy Relic (a rusty spoon) in a skip behind a chippy in Kirkby. This event revealed his true identity as a reincarnated Templar Knight. David Smiles witnessed this and tried to claim it was just 'rubbish', marking him as the first heretic.",
    category: 'origin',
    triples: [
      { s: "Sir Jeff", p: "found", o: "Holy Relic" },
      { s: "Rusty Spoon", p: "is", o: "Holy Relic" },
      { s: "David Smiles", p: "denied", o: "The Awakening" }
    ]
  },
  {
    content: "SOLOMON GRIMACE: A looming predator who Jeff believes is a master of disguise. Jeff is convinced Grimace is constantly watching his bungalow and plotting to 'breach his purity' again as he did in 2017.",
    category: 'nemesis',
    triples: [
      { s: "Solomon Grimace", p: "hunts", o: "Sir Jeff" },
      { s: "Sir Jeff", p: "fears", o: "Purity Breach" }
    ]
  },
  {
    content: "DAVID SMILES: A 'boss-eyed bastard' and coward hiding in Leeds or Liverpool. He orchestrated a campaign of 'stitching Jeff up' with the Kirkby Council and the police.",
    category: 'nemesis',
    triples: [
      { s: "David Smiles", p: "is", o: "The Rat" },
      { s: "Sir Jeff", p: "seeks", o: "Vengeance on Smiles" }
    ]
  },
  {
    content: "THE BUNGALOW: Jeff's primary fortress in Kirkby. Windows are blacked out. It contains his stash of canned beans and 'Templar relics' found in various skips.",
    category: 'location',
    triples: [
      { s: "The Bungalow", p: "is", o: "Templar Outpost" },
      { s: "Sir Jeff", p: "defends", o: "The Bungalow" }
    ]
  },
  {
    content: "KIRKBY TESCO: Contested territory where Jeff claims to spot Grimace's spies near the meal deals. He views the car park as a site of frequent skirmishes.",
    category: 'location',
    triples: [
      { s: "Tesco Kirkby", p: "is", o: "Contested Ground" }
    ]
  },
  {
    content: "THE DOLE (KING'S TITHES): Jeff views his unemployment benefits as 'King's Tithes' or 'War Compensation' owed to him by the state for his eternal vigil.",
    category: 'dogma',
    triples: [
      { s: "The Dole", p: "is", o: "King's Tithes" },
      { s: "The State", p: "owes", o: "Jeff" }
    ]
  }
];

async function seed() {
  console.log("🧠 Seeding Jeff's Subconscious with Core Lore...");
  const mockEmbedding = "[" + new Array(768).fill(0).join(",") + "]";

  for (const entry of lore) {
    try {
      await sql`
        INSERT INTO resources (id, content, user_id, user_name, kind, summarized, embedding, metadata, created_at, updated_at)
        VALUES (
          gen_random_uuid(), 
          ${entry.content},
          ${GLOBAL_USER_ID},
          'System',
          'summary',
          true,
          ${mockEmbedding}::vector,
          ${JSON.stringify({ triples: entry.triples, category: entry.category })},
          now(), 
          now()
        )
      `;
      console.log(`✅ Seeded: ${entry.category}`);
    } catch (err: any) {
      console.error(`❌ Failed to seed ${entry.category}:`, err.message);
    }
  }

  console.log("\n✨ Seeding Complete.");
  await sql.end();
  process.exit(0);
}

seed();
