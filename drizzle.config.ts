import type { Config } from 'drizzle-kit';

const connectionString = process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_U3gfSyB6IOnr@ep-ancient-pine-aegjza6w-pooler.c-2.us-east-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require';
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
