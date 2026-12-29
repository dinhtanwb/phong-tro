ALTER TABLE "app"."reports" DROP CONSTRAINT "reports_listing_id_listings_id_fk";
--> statement-breakpoint
ALTER TABLE "app"."reports" ALTER COLUMN "listing_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."reports" ADD COLUMN "listing_title" text NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."reports" ADD CONSTRAINT "reports_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "app"."listings"("id") ON DELETE set null ON UPDATE no action;