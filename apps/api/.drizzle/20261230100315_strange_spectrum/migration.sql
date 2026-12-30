ALTER TABLE "user_decorations" ALTER COLUMN "decoration_type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "decoration_type";--> statement-breakpoint
CREATE TYPE "decoration_type" AS ENUM('frame', 'banner', 'title');--> statement-breakpoint
ALTER TABLE "user_decorations" ALTER COLUMN "decoration_type" SET DATA TYPE "decoration_type" USING "decoration_type"::"decoration_type";