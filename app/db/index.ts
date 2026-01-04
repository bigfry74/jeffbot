import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL || 'postgres://jeff:password123@db:5432/jeff_memory';

// Disable prefetch to avoid issues in serverless/docker envs
const client = postgres(connectionString, { prepare: false });
export const db = drizzle(client, { schema });
