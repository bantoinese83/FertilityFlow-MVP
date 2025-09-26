import type { Config } from 'drizzle-kit';

// Database connection - requires DATABASE_URL environment variable to be set
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is required for database operations. Please check your .env file.');
}

export default {
  schema: './server/db/schema.ts',
  out: './server/db/migrations',
  dialect: 'postgresql',
  driver: 'pg',
  dbCredentials: {
    connectionString: connectionString
  },
} satisfies Config;
