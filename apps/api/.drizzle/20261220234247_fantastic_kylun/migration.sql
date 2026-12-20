CREATE TYPE "day_of_week" AS ENUM('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday');--> statement-breakpoint
CREATE TYPE "schedule_slot_type" AS ENUM('lesson', 'break', 'activity');--> statement-breakpoint
CREATE TABLE "duty_schedules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"day" "day_of_week" NOT NULL,
	"user_id" uuid NOT NULL,
	"notes" text,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "duty_schedules_day_user_id_unique" UNIQUE("day","user_id")
);
--> statement-breakpoint
CREATE TABLE "lesson_schedules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"day" "day_of_week" NOT NULL,
	"start_period" integer NOT NULL,
	"end_period" integer NOT NULL,
	"subject" text NOT NULL,
	"teacher_name" text,
	"room" text,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schedule_slots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"day" "day_of_week" NOT NULL,
	"slot_type" "schedule_slot_type" NOT NULL,
	"period_number" integer,
	"label" text NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"note" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schedule_slots_day_sort_order_unique" UNIQUE("day","sort_order")
);
--> statement-breakpoint
CREATE INDEX "lesson_schedules_day_period_idx" ON "lesson_schedules" ("day","start_period");--> statement-breakpoint
CREATE UNIQUE INDEX "schedule_slots_day_period_idx" ON "schedule_slots" ("day","period_number") WHERE "period_number" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "duty_schedules" ADD CONSTRAINT "duty_schedules_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "duty_schedules" ADD CONSTRAINT "duty_schedules_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "lesson_schedules" ADD CONSTRAINT "lesson_schedules_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "schedule_slots" ADD CONSTRAINT "schedule_slots_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL;