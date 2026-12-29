DROP INDEX "assignments_classroom_item_unique_idx";--> statement-breakpoint
ALTER TABLE "assignments" DROP COLUMN "source";--> statement-breakpoint
ALTER TABLE "assignments" DROP COLUMN "classroom_course_id";--> statement-breakpoint
ALTER TABLE "assignments" DROP COLUMN "classroom_item_id";--> statement-breakpoint
ALTER TABLE "assignments" DROP COLUMN "classroom_url";--> statement-breakpoint
DROP TYPE "assignment_source";