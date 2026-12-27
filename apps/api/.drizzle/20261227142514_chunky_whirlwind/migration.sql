CREATE TYPE "treasury_income_source" AS ENUM('dues', 'external');--> statement-breakpoint
ALTER TABLE "treasury_transactions" ADD COLUMN "income_source" "treasury_income_source";--> statement-breakpoint
ALTER TABLE "treasury_transactions" ADD COLUMN "title" text;--> statement-breakpoint
UPDATE "treasury_transactions" AS t
SET
	"income_source" = CASE
		WHEN t."type" = 'income' AND lower(trim(t."category")) IN ('kas mingguan', 'kas_mingguan') AND t."user_id" IS NOT NULL THEN 'dues'::"treasury_income_source"
		WHEN t."type" = 'income' THEN 'external'::"treasury_income_source"
		ELSE NULL
	END,
	"title" = CASE
		WHEN t."type" = 'income' AND lower(trim(t."category")) IN ('kas mingguan', 'kas_mingguan') AND t."user_id" IS NOT NULL THEN
			'Kas Mingguan oleh ' || COALESCE((SELECT u."display_name" FROM "users" u WHERE u."id" = t."user_id"), 'Siswa')
		ELSE COALESCE(NULLIF(trim(t."description"), ''), t."category")
	END,
	"description" = CASE
		WHEN t."type" = 'income' AND lower(trim(t."category")) IN ('kas mingguan', 'kas_mingguan') AND t."user_id" IS NOT NULL THEN NULL
		ELSE t."description"
	END;--> statement-breakpoint
ALTER TABLE "treasury_transactions" ALTER COLUMN "title" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "treasury_transactions" DROP COLUMN "category";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "profile_visibility" SET DEFAULT '{"featuredMedals":true,"featuredBadges":true,"recentlyEarned":true,"journals":true,"assignments":true}';