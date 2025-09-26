import type { Config } from 'drizzle-kit';

// Database connection - requires DATABASE_URL environment variable to be set
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is required for database operations. Please check your .env file.');
}
const isSQLite = connectionString.startsWith('sqlite:');

// For development, we'll skip migrations if database isn't available
export default {
  schema: './server/db/schema.ts',
  out: './server/db/migrations',
  dialect: isSQLite ? 'sqlite' : 'postgresql',
  dbCredentials: isSQLite
    ? { url: connectionString }
    : (() => {
        const url = new URL(connectionString);
        return {
          host: url.hostname,
          port: parseInt(url.port) || 5432,
          user: url.username,
          password: url.password,
          database: url.pathname.slice(1), // Remove leading slash
          ssl: 'require' as const,
        };
      })(),
} satisfies Config;
