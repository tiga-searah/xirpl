CREATE TABLE "assignment_recipients" (
	"assignment_id" uuid,
	"user_id" uuid,
	CONSTRAINT "assignment_recipients_pkey" PRIMARY KEY("assignment_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "assignments" ADD COLUMN "topic" text;--> statement-breakpoint
ALTER TABLE "assignments" ADD COLUMN "max_points" integer;--> statement-breakpoint
ALTER TABLE "assignment_recipients" ADD CONSTRAINT "assignment_recipients_assignment_id_assignments_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "assignments"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "assignment_recipients" ADD CONSTRAINT "assignment_recipients_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;