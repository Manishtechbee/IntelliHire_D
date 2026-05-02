import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as dotenv from "dotenv";
import { sql } from "drizzle-orm";

dotenv.config();

const sqlClient = neon(process.env.DATABASE_URL!);
const db = drizzle(sqlClient);

async function main() {
  console.log("Adding indexes to meetings table for better performance...");
  try {
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_meetings_user_id ON meetings(user_id);
      CREATE INDEX IF NOT EXISTS idx_meetings_participant_email ON meetings(participant_email);
      CREATE INDEX IF NOT EXISTS idx_meetings_type ON meetings(type);
    `);
    console.log("Indexes added successfully.");
  } catch (error) {
    console.error("Migration failed:", error);
  }
}

main();
