import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_matches_penalties_side" AS ENUM('ours', 'opp');
  ALTER TABLE "matches_penalties" ADD COLUMN "side" "enum_matches_penalties_side" DEFAULT 'ours';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "matches_penalties" DROP COLUMN "side";
  DROP TYPE "public"."enum_matches_penalties_side";`)
}
