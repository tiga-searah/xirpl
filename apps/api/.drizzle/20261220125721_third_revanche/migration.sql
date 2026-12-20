CREATE TYPE "assignment_source" AS ENUM('internal', 'classroom');--> statement-breakpoint
CREATE TYPE "submission_status" AS ENUM('pending', 'done');--> statement-breakpoint
CREATE TABLE "assignment_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"assignment_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" "submission_status" DEFAULT 'pending'::"submission_status" NOT NULL,
	"completed_at" timestamp with time zone,
	"xp_earned" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "assignment_submissions_assignment_id_user_id_unique" UNIQUE("assignment_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"description" text,
	"deadline" timestamp with time zone,
	"source" "assignment_source" DEFAULT 'internal'::"assignment_source" NOT NULL,
	"classroom_course_id" text,
	"classroom_item_id" text,
	"classroom_url" text,
	"attachments" jsonb DEFAULT '[]' NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "assignments_classroom_item_unique_idx" ON "assignments" ("classroom_course_id","classroom_item_id") WHERE "classroom_course_id" IS NOT NULL AND "classroom_item_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "assignment_submissions" ADD CONSTRAINT "assignment_submissions_assignment_id_assignments_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "assignments"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "assignment_submissions" ADD CONSTRAINT "assignment_submissions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL;