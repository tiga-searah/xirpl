CREATE TABLE "user_settings" (
	"user_id" uuid PRIMARY KEY,
	"push_checkin_reminder" boolean DEFAULT true NOT NULL,
	"push_journal_reminder" boolean DEFAULT true NOT NULL,
	"push_announcements" boolean DEFAULT true NOT NULL,
	"email_announcements" boolean DEFAULT true NOT NULL,
	"push_awards" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;