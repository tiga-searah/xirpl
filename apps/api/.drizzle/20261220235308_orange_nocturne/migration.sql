CREATE TYPE "activity_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TABLE "activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"slug" text NOT NULL UNIQUE,
	"name" text NOT NULL,
	"status" "activity_status" DEFAULT 'active'::"activity_status" NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bazaar_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"activity_id" uuid NOT NULL,
	"buyer_name" text NOT NULL,
	"seller_name" text NOT NULL,
	"food_qty" integer DEFAULT 0 NOT NULL,
	"drink_qty" integer DEFAULT 0 NOT NULL,
	"food_flavors" text[] DEFAULT '{}'::text[] NOT NULL,
	"price" integer DEFAULT 0 NOT NULL,
	"location" text,
	"notes" text,
	"done" boolean DEFAULT false NOT NULL,
	"recorded_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "bazaar_orders_activity_created_at_idx" ON "bazaar_orders" ("activity_id","created_at");--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "bazaar_orders" ADD CONSTRAINT "bazaar_orders_activity_id_activities_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "bazaar_orders" ADD CONSTRAINT "bazaar_orders_recorded_by_users_id_fkey" FOREIGN KEY ("recorded_by") REFERENCES "users"("id") ON DELETE SET NULL;