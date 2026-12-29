ALTER TABLE "holidays" DROP CONSTRAINT "holidays_date_key";--> statement-breakpoint
ALTER TABLE "holidays" ADD CONSTRAINT "holidays_date_name_unique" UNIQUE("date","name");