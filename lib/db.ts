import "server-only";
import { neon } from "@neondatabase/serverless";

/**
 * Runs one query: sql`select * from lists where id = ${id}`. The values are
 * sent apart from the text, so nobody can sneak their own SQL into a query.
 */
export const sql = neon(process.env.DATABASE_URL!);
