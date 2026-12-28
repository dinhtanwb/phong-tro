ALTER TABLE "app"."listings" ALTER COLUMN "latitude" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."listings" ALTER COLUMN "longitude" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."listings" ADD CONSTRAINT "listings_location_complete" CHECK (("app"."listings"."latitude" is null) = ("app"."listings"."longitude" is null));