CREATE TYPE "work_type" AS ENUM('assignment', 'question', 'material');--> statement-breakpoint
ALTER TABLE "assignment_recipients" RENAME TO "work_recipients";--> statement-breakpoint
ALTER TABLE "assignment_submissions" RENAME TO "work_submissions";--> statement-breakpoint
ALTER TABLE "assignments" RENAME TO "works";--> statement-breakpoint
ALTER TABLE "work_recipients" RENAME COLUMN "assignment_id" TO "work_id";--> statement-breakpoint
ALTER TABLE "work_submissions" RENAME COLUMN "assignment_id" TO "work_id";--> statement-breakpoint
ALTER TABLE "works" ADD COLUMN "type" "work_type" DEFAULT 'assignment'::"work_type" NOT NULL;