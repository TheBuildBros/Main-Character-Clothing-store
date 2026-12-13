import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "../drizzle/schema";

// prepare: false and max_pipeline: 1 are required for Supabase's transaction pooler (port 6543):
// postgres@4.x defaults to max_pipeline: 100, and pipelining queries on port 6543 stalls connections indefinitely.
const client = postgres(process.env.DATABASE_URL!, {
  prepare: false,
  max: 10,
  max_pipeline: 1,
  idle_timeout: 20,
  connect_timeout: 15,
  query_timeout: 15,
  queue_timeout: 15,
});

export const db = drizzle(client, { schema });

export async function closeDb(): Promise<void> {
  await client.end({ timeout: 5 });
}
