CREATE TYPE "decoration_type" AS ENUM('frame', 'banner', 'title', 'color');--> statement-breakpoint
CREATE TABLE "user_decorations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"decoration_slug" text NOT NULL,
	"decoration_type" "decoration_type" NOT NULL,
	"is_equipped" boolean DEFAULT false NOT NULL,
	"unlocked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_decorations_user_id_decoration_slug_unique" UNIQUE("user_id","decoration_slug")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "is_active";--> statement-breakpoint
CREATE UNIQUE INDEX "user_decorations_one_equipped_idx" ON "user_decorations" ("user_id","decoration_type") WHERE "is_equipped" = true;--> statement-breakpoint
ALTER TABLE "user_decorations" ADD CONSTRAINT "user_decorations_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;