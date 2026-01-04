import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './app/db/schema.ts', // Verify if 'app/' should be here
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
