ALTER TYPE "app"."admin_action" ADD VALUE 'lock';--> statement-breakpoint
ALTER TABLE "app"."admin_actions" ALTER COLUMN "listing_title" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."admin_actions" ADD COLUMN "member_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."admin_actions" ADD COLUMN "member_name" text;--> statement-breakpoint
ALTER TABLE "app"."profiles" ADD COLUMN "locked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "app"."profiles" ADD COLUMN "lock_reason" text;--> statement-breakpoint
ALTER TABLE "app"."admin_actions" ADD CONSTRAINT "admin_actions_member_id_profiles_id_fk" FOREIGN KEY ("member_id") REFERENCES "app"."profiles"("id") ON DELETE set null ON UPDATE no action;