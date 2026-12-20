CREATE TYPE "due_status" AS ENUM('unpaid', 'paid');--> statement-breakpoint
CREATE TYPE "treasury_tx_type" AS ENUM('income', 'expense');--> statement-breakpoint
CREATE TABLE "treasury_dues" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"period_year" integer NOT NULL,
	"period_week" integer NOT NULL,
	"amount_due" integer NOT NULL,
	"status" "due_status" DEFAULT 'unpaid'::"due_status" NOT NULL,
	"paid_at" timestamp with time zone,
	"transaction_id" uuid,
	"xp_earned" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "treasury_dues_user_id_period_year_period_week_unique" UNIQUE("user_id","period_year","period_week")
);
--> statement-breakpoint
CREATE TABLE "treasury_settings" (
	"id" integer PRIMARY KEY DEFAULT 1,
	"weekly_fee" integer DEFAULT 5000 NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "treasury_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"type" "treasury_tx_type" NOT NULL,
	"amount" integer NOT NULL,
	"category" text NOT NULL,
	"description" text,
	"user_id" uuid,
	"transaction_date" date NOT NULL,
	"recorded_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "treasury_dues" ADD CONSTRAINT "treasury_dues_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "treasury_dues" ADD CONSTRAINT "treasury_dues_transaction_id_treasury_transactions_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "treasury_transactions"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "treasury_settings" ADD CONSTRAINT "treasury_settings_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "treasury_transactions" ADD CONSTRAINT "treasury_transactions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "treasury_transactions" ADD CONSTRAINT "treasury_transactions_recorded_by_users_id_fkey" FOREIGN KEY ("recorded_by") REFERENCES "users"("id") ON DELETE SET NULL;