ALTER TABLE "lesson_schedules" ADD COLUMN "teacher_id" uuid;--> statement-breakpoint
ALTER TABLE "lesson_schedules" DROP COLUMN "teacher_name";--> statement-breakpoint
ALTER TABLE "lesson_schedules" ADD CONSTRAINT "lesson_schedules_teacher_id_users_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE SET NULL;