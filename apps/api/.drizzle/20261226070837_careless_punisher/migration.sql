ALTER TABLE "users" ADD COLUMN "banner_url" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "featured_achievements" jsonb;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "profile_visibility" jsonb DEFAULT '{"featuredMedals":true,"recentlyEarned":true,"journals":true,"assignments":true}' NOT NULL;