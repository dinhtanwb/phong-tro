ALTER TYPE "app"."admin_action" ADD VALUE 'resolve_reports';--> statement-breakpoint
ALTER TYPE "app"."admin_action" ADD VALUE 'dismiss_reports';--> statement-breakpoint
ALTER TABLE "app"."reports" ADD COLUMN "note" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."reports" ADD COLUMN "handled_by" uuid;--> statement-breakpoint
ALTER TABLE "app"."reports" ADD COLUMN "handled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "app"."reports" ADD CONSTRAINT "reports_handled_by_profiles_id_fk" FOREIGN KEY ("handled_by") REFERENCES "app"."profiles"("id") ON DELETE set null ON UPDATE no action;