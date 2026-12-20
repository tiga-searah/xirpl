CREATE TYPE "notification_type" AS ENUM('announcement', 'announcement_reminder', 'checkin_reminder', 'journal_reminder', 'badge_awarded');--> statement-breakpoint
CREATE TABLE "user_stats" (
	"user_id" uuid PRIMARY KEY,
	"on_time_checkins" integer DEFAULT 0 NOT NULL,
	"freeze_used_count" integer DEFAULT 0 NOT NULL,
	"total_journal_points" integer DEFAULT 0 NOT NULL,
	"perfect_journal_days" integer DEFAULT 0 NOT NULL,
	"full_core_worship_days" integer DEFAULT 0 NOT NULL,
	"extra_sunnah_count" integer DEFAULT 0 NOT NULL,
	"verified_workouts" integer DEFAULT 0 NOT NULL,
	"total_study_minutes" integer DEFAULT 0 NOT NULL,
	"completed_assignments" integer DEFAULT 0 NOT NULL,
	"early_assignments" integer DEFAULT 0 NOT NULL,
	"paid_dues_count" integer DEFAULT 0 NOT NULL,
	"on_time_dues_count" integer DEFAULT 0 NOT NULL,
	"recorded_tx_count" integer DEFAULT 0 NOT NULL,
	"completed_checklists_before_h_0" integer DEFAULT 0 NOT NULL,
	"completed_quests_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"type" "notification_type" NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"data" jsonb DEFAULT '{}' NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_achievements" ADD COLUMN "seen_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user_badges" ADD COLUMN "seen_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user_decorations" ADD COLUMN "seen_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "notifications_user_created_at_idx" ON "notifications" ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_user_read_at_idx" ON "notifications" ("user_id","read_at");--> statement-breakpoint
ALTER TABLE "user_stats" ADD CONSTRAINT "user_stats_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;