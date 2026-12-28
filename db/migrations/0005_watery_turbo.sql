CREATE TABLE "app"."listing_drafts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"values" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."listing_drafts" ADD CONSTRAINT "listing_drafts_owner_id_profiles_id_fk" FOREIGN KEY ("owner_id") REFERENCES "app"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "listing_drafts_owner_idx" ON "app"."listing_drafts" USING btree ("owner_id","updated_at");