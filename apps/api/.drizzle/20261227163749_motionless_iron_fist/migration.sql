ALTER TABLE "lesson_schedules" ADD COLUMN "color" text;--> statement-breakpoint
UPDATE "lesson_schedules"
SET "color" = CASE lower(trim("subject"))
	WHEN 'bahasa inggris' THEN 'orange'
	WHEN 'pabp' THEN 'pink'
	WHEN 'kik' THEN 'amber'
	WHEN 'rpl-ptgm' THEN 'green'
	WHEN 'mapel pilihan desain grafis' THEN '#9ebbff'
	WHEN 'rpl-pweb' THEN 'violet'
	WHEN 'mapel pilihan bahasa jepang' THEN '#fef9c3'
	WHEN 'bhs indonesia' THEN 'sky'
	WHEN 'sejarah' THEN '#6b3a0a'
	WHEN 'pendidikan pancasila' THEN 'blue'
	WHEN 'bahasa jawa' THEN 'emerald'
	WHEN 'pend. jasmani olahraga kesehatan' THEN 'violet'
	WHEN 'matematika' THEN '#9b2c2c'
	WHEN 'bimbingan konseling' THEN 'yellow'
	ELSE "color"
END
WHERE "color" IS NULL;