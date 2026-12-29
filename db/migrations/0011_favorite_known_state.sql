ALTER TABLE "app"."favorites" ADD COLUMN "known_rent" integer;--> statement-breakpoint
ALTER TABLE "app"."favorites" ADD COLUMN "known_rented" boolean DEFAULT false NOT NULL;