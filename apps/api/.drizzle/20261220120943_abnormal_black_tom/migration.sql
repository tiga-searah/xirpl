CREATE TYPE "exercise_intensity" AS ENUM('light', 'medium', 'heavy');--> statement-breakpoint
CREATE TYPE "journal_type" AS ENUM('habit', 'ramadan');--> statement-breakpoint
CREATE TABLE "journal_exercise_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"journal_id" uuid NOT NULL UNIQUE,
	"performed" boolean NOT NULL,
	"skip_reason" text,
	"exercise_type" text,
	"intensity" "exercise_intensity",
	"duration_minutes" integer,
	"proof_url" text,
	"points" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "journal_study_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"journal_id" uuid NOT NULL UNIQUE,
	"performed" boolean NOT NULL,
	"skip_reason" text,
	"topic" text,
	"media" text,
	"duration_minutes" integer,
	"start_proof_url" text,
	"finish_proof_url" text,
	"points" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "journal_worship_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"journal_id" uuid NOT NULL,
	"name" text NOT NULL,
	"is_core" boolean DEFAULT false NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	"points" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "journals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"type" "journal_type" DEFAULT 'habit'::"journal_type" NOT NULL,
	"checkin_id" uuid,
	"checkin_points" integer DEFAULT 0 NOT NULL,
	"total_points" integer DEFAULT 0 NOT NULL,
	"xp_earned" integer DEFAULT 0 NOT NULL,
	"multiplier" numeric(4,2) DEFAULT '1.00' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "journals_user_id_date_type_unique" UNIQUE("user_id","date","type")
);
--> statement-breakpoint
ALTER TABLE "journal_exercise_entries" ADD CONSTRAINT "journal_exercise_entries_journal_id_journals_id_fkey" FOREIGN KEY ("journal_id") REFERENCES "journals"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "journal_study_entries" ADD CONSTRAINT "journal_study_entries_journal_id_journals_id_fkey" FOREIGN KEY ("journal_id") REFERENCES "journals"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "journal_worship_entries" ADD CONSTRAINT "journal_worship_entries_journal_id_journals_id_fkey" FOREIGN KEY ("journal_id") REFERENCES "journals"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "journals" ADD CONSTRAINT "journals_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "journals" ADD CONSTRAINT "journals_checkin_id_checkins_id_fkey" FOREIGN KEY ("checkin_id") REFERENCES "checkins"("id") ON DELETE SET NULL;