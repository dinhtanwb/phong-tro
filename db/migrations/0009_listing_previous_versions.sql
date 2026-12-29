CREATE TABLE "app"."listing_previous_versions" (
	"listing_id" uuid PRIMARY KEY NOT NULL,
	"content" jsonb NOT NULL,
	"rejection_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."listing_previous_versions" ADD CONSTRAINT "listing_previous_versions_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "app"."listings"("id") ON DELETE cascade ON UPDATE no action;