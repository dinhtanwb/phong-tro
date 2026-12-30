ALTER TYPE "app"."admin_action" ADD VALUE 'verify_phone';--> statement-breakpoint
ALTER TYPE "app"."admin_action" ADD VALUE 'unverify_phone';--> statement-breakpoint
ALTER TABLE "app"."profiles" ADD COLUMN "phone_verified_at" timestamp with time zone;