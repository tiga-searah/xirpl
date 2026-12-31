ALTER TABLE "bazaar_orders" DROP CONSTRAINT "bazaar_orders_activity_id_activities_id_fkey";--> statement-breakpoint
DROP TABLE "activities";--> statement-breakpoint
DROP INDEX "bazaar_orders_activity_created_at_idx";--> statement-breakpoint
ALTER TABLE "bazaar_orders" DROP COLUMN "activity_id";--> statement-breakpoint
CREATE INDEX "bazaar_orders_created_at_idx" ON "bazaar_orders" ("created_at");--> statement-breakpoint
DROP TYPE "activity_status";