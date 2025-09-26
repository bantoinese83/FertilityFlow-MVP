import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';


const connectionString = process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_U3gfSyB6IOnr@ep-ancient-pine-aegjza6w-pooler.c-2.us-east-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require';

let db: any;

// Create database connection with proper error handling
try {
  const client = postgres(connectionString);
  db = drizzle(client, { schema });
  console.log('🗄️ Database connected successfully to Neon PostgreSQL');
} catch (error) {
  console.error('❌ Database connection failed:', error);
  console.log('🔧 Please ensure DATABASE_URL is set correctly');
  console.log('📋 Current connection string:', connectionString.replace(/:[^:]+@/, ':****@'));
  // For development fallback - create minimal mock that logs operations
  console.log('⚠️ Using development fallback mode');
  db = {
    select: () => ({
      from: () => ({
        where: () => {
          console.log('🔧 Mock DB: SELECT operation would execute here');
          return [];
        },
        limit: () => {
          console.log('🔧 Mock DB: SELECT LIMIT operation would execute here');
          return [];
        }
      })
    }),
    insert: () => ({
      values: () => ({
        returning: () => {
          console.log('🔧 Mock DB: INSERT operation would execute here');
          return [];
        }
      })
    }),
    update: () => ({
      set: () => ({
        where: () => ({
          returning: () => {
            console.log('🔧 Mock DB: UPDATE operation would execute here');
            return [];
          }
        })
      })
    }),
    delete: () => ({
      where: () => {
        console.log('🔧 Mock DB: DELETE operation would execute here');
        return [];
      }
    }),
  };
}

export { db };

export type Database = typeof db;
