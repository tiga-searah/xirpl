CREATE TYPE "leaderboard_category" AS ENUM('xp', 'assignments', 'journal', 'streaks');--> statement-breakpoint
CREATE TYPE "quest_status" AS ENUM('active', 'completed', 'expired');--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"description" text,
	"multiplier" numeric(4,2) DEFAULT '1.00' NOT NULL,
	"target_module" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leaderboard_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"period_month" text NOT NULL,
	"category" "leaderboard_category" NOT NULL,
	"user_id" uuid NOT NULL,
	"score" integer NOT NULL,
	"tie_breaker_ts" timestamp with time zone NOT NULL,
	"rank" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "leaderboard_snapshots_period_month_category_user_id_unique" UNIQUE("period_month","category","user_id")
);
--> statement-breakpoint
CREATE TABLE "user_achievements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"achievement_slug" text NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"unlocked_at" timestamp with time zone,
	CONSTRAINT "user_achievements_user_id_achievement_slug_unique" UNIQUE("user_id","achievement_slug")
);
--> statement-breakpoint
CREATE TABLE "user_badges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"badge_slug" text NOT NULL,
	"period_month" text,
	"awarded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_quests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"quest_slug" text NOT NULL,
	"assigned_date" date NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"status" "quest_status" DEFAULT 'active'::"quest_status" NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "user_quests_user_id_quest_slug_assigned_date_unique" UNIQUE("user_id","quest_slug","assigned_date")
);
--> statement-breakpoint
CREATE INDEX "leaderboard_snapshots_month_cat_rank_idx" ON "leaderboard_snapshots" ("period_month","category","rank");--> statement-breakpoint
CREATE UNIQUE INDEX "user_badges_permanent_unique_idx" ON "user_badges" ("user_id","badge_slug") WHERE "period_month" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "user_badges_monthly_unique_idx" ON "user_badges" ("user_id","badge_slug","period_month") WHERE "period_month" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "leaderboard_snapshots" ADD CONSTRAINT "leaderboard_snapshots_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_achievements" ADD CONSTRAINT "user_achievements_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_quests" ADD CONSTRAINT "user_quests_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;