ALTER TYPE "app"."admin_action" ADD VALUE 'block';--> statement-breakpoint
ALTER TYPE "app"."listing_status" ADD VALUE 'blocked';--> statement-breakpoint
ALTER TABLE "app"."listings" ADD COLUMN "blocked_reason" text;--> statement-breakpoint
ALTER TABLE "app"."listings" ADD COLUMN "blocked_from" "app"."listing_status";