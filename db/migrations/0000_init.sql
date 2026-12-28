CREATE SCHEMA "app";
--> statement-breakpoint
CREATE TYPE "app"."fee_type" AS ENUM('electricity', 'water', 'parking', 'internet', 'service');--> statement-breakpoint
CREATE TYPE "app"."fee_unit" AS ENUM('per_kwh', 'per_m3', 'per_person', 'per_vehicle', 'per_month');--> statement-breakpoint
CREATE TYPE "app"."listing_status" AS ENUM('pending', 'published', 'rejected', 'rented', 'hidden');--> statement-breakpoint
CREATE TYPE "app"."report_reason" AS ENUM('wrong_price', 'already_rented', 'fake_photos', 'scam', 'other');--> statement-breakpoint
CREATE TYPE "app"."report_status" AS ENUM('open', 'resolved', 'dismissed');--> statement-breakpoint
CREATE TYPE "app"."room_type" AS ENUM('room', 'mini_apartment', 'dorm_bed', 'whole_house');--> statement-breakpoint
CREATE TYPE "app"."user_role" AS ENUM('renter', 'landlord', 'admin');--> statement-breakpoint
CREATE TABLE "app"."amenities" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."favorites" (
	"profile_id" uuid NOT NULL,
	"listing_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "favorites_profile_id_listing_id_pk" PRIMARY KEY("profile_id","listing_id")
);
--> statement-breakpoint
CREATE TABLE "app"."listing_amenities" (
	"listing_id" uuid NOT NULL,
	"amenity_code" text NOT NULL,
	CONSTRAINT "listing_amenities_listing_id_amenity_code_pk" PRIMARY KEY("listing_id","amenity_code")
);
--> statement-breakpoint
CREATE TABLE "app"."listing_fees" (
	"listing_id" uuid NOT NULL,
	"type" "app"."fee_type" NOT NULL,
	"unit" "app"."fee_unit" NOT NULL,
	"amount" integer NOT NULL,
	CONSTRAINT "listing_fees_listing_id_type_pk" PRIMARY KEY("listing_id","type"),
	CONSTRAINT "listing_fees_amount_not_negative" CHECK ("app"."listing_fees"."amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "app"."listing_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"storage_key" text NOT NULL,
	"position" smallint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"room_type" "app"."room_type" NOT NULL,
	"monthly_rent" integer NOT NULL,
	"deposit" integer DEFAULT 0 NOT NULL,
	"area_sqm" smallint NOT NULL,
	"max_occupants" smallint NOT NULL,
	"street" text NOT NULL,
	"ward" text NOT NULL,
	"legacy_area" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"status" "app"."listing_status" DEFAULT 'pending' NOT NULL,
	"rejection_reason" text,
	"is_verified" boolean DEFAULT false NOT NULL,
	"is_sample" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "listings_rent_positive" CHECK ("app"."listings"."monthly_rent" > 0),
	CONSTRAINT "listings_deposit_not_negative" CHECK ("app"."listings"."deposit" >= 0),
	CONSTRAINT "listings_area_positive" CHECK ("app"."listings"."area_sqm" > 0),
	CONSTRAINT "listings_occupants_positive" CHECK ("app"."listings"."max_occupants" > 0),
	CONSTRAINT "listings_latitude_range" CHECK ("app"."listings"."latitude" between -90 and 90),
	CONSTRAINT "listings_longitude_range" CHECK ("app"."listings"."longitude" between -180 and 180)
);
--> statement-breakpoint
CREATE TABLE "app"."profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" text NOT NULL,
	"phone" text,
	"role" "app"."user_role" DEFAULT 'renter' NOT NULL,
	"is_sample" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"reporter_id" uuid,
	"reason" "app"."report_reason" NOT NULL,
	"details" text,
	"status" "app"."report_status" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."universities" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"campus" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."favorites" ADD CONSTRAINT "favorites_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "app"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."favorites" ADD CONSTRAINT "favorites_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "app"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."listing_amenities" ADD CONSTRAINT "listing_amenities_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "app"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."listing_amenities" ADD CONSTRAINT "listing_amenities_amenity_code_amenities_code_fk" FOREIGN KEY ("amenity_code") REFERENCES "app"."amenities"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."listing_fees" ADD CONSTRAINT "listing_fees_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "app"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."listing_images" ADD CONSTRAINT "listing_images_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "app"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."listings" ADD CONSTRAINT "listings_owner_id_profiles_id_fk" FOREIGN KEY ("owner_id") REFERENCES "app"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."reports" ADD CONSTRAINT "reports_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "app"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."reports" ADD CONSTRAINT "reports_reporter_id_profiles_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "app"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "listing_images_position_idx" ON "app"."listing_images" USING btree ("listing_id","position");--> statement-breakpoint
CREATE INDEX "listings_status_created_idx" ON "app"."listings" USING btree ("status","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "listings_status_rent_idx" ON "app"."listings" USING btree ("status","monthly_rent");--> statement-breakpoint
CREATE INDEX "listings_owner_idx" ON "app"."listings" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "reports_status_idx" ON "app"."reports" USING btree ("status","created_at");