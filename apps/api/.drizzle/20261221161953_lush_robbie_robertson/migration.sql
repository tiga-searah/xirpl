ALTER TYPE "due_status" ADD VALUE 'partial' BEFORE 'paid';--> statement-breakpoint
CREATE TABLE "class_positions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"user_id" uuid,
	"parent_id" uuid,
	"order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "treasury_due_allocations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"transaction_id" uuid NOT NULL,
	"due_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "treasury_due_allocations_transaction_id_due_id_unique" UNIQUE("transaction_id","due_id")
);
--> statement-breakpoint
CREATE TABLE "treasury_week_overrides" (
	"period_year" integer,
	"period_week" integer,
	"kas_date" date NOT NULL,
	"reason" text,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "treasury_week_overrides_pkey" PRIMARY KEY("period_year","period_week")
);
--> statement-breakpoint
ALTER TABLE "treasury_dues" DROP CONSTRAINT "treasury_dues_transaction_id_treasury_transactions_id_fkey";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "nis" text;--> statement-breakpoint
ALTER TABLE "treasury_dues" ADD COLUMN "amount_paid" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "treasury_settings" ADD COLUMN "start_date" date DEFAULT CURRENT_DATE NOT NULL;--> statement-breakpoint
ALTER TABLE "treasury_settings" ADD COLUMN "kas_day" "day_of_week" DEFAULT 'friday'::"day_of_week" NOT NULL;--> statement-breakpoint
ALTER TABLE "treasury_dues" DROP COLUMN "transaction_id";--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_nis_key" UNIQUE("nis");--> statement-breakpoint
CREATE INDEX "class_positions_parent_id_idx" ON "class_positions" ("parent_id");--> statement-breakpoint
ALTER TABLE "class_positions" ADD CONSTRAINT "class_positions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "class_positions" ADD CONSTRAINT "class_positions_parent_id_class_positions_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "class_positions"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "treasury_due_allocations" ADD CONSTRAINT "treasury_due_allocations_0LixZ7h2nAEV_fkey" FOREIGN KEY ("transaction_id") REFERENCES "treasury_transactions"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "treasury_due_allocations" ADD CONSTRAINT "treasury_due_allocations_due_id_treasury_dues_id_fkey" FOREIGN KEY ("due_id") REFERENCES "treasury_dues"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "treasury_week_overrides" ADD CONSTRAINT "treasury_week_overrides_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL;