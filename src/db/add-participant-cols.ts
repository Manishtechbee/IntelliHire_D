import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as dotenv from "dotenv";
import { sql } from "drizzle-orm";

dotenv.config();

const sqlClient = neon(process.env.DATABASE_URL!);
const db = drizzle(sqlClient);

async function main() {
  console.log("Running manual migration to add participant_email and host_joined to meetings...");
  try {
    await db.execute(sql`
      ALTER TABLE meetings 
      ADD COLUMN IF NOT EXISTS participant_email TEXT,
      ADD COLUMN IF NOT EXISTS host_joined BOOLEAN NOT NULL DEFAULT false;
    `);
    console.log("Columns added successfully.");
  } catch (error) {
    console.error("Migration failed:", error);
  }
}

main();
