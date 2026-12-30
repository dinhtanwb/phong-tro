CREATE TYPE "app"."error_source" AS ENUM('server', 'browser');--> statement-breakpoint
CREATE TABLE "app"."error_groups" (
	"key" text PRIMARY KEY NOT NULL,
	"source" "app"."error_source" NOT NULL,
	"task" text NOT NULL,
	"message" text NOT NULL,
	"total" integer DEFAULT 1 NOT NULL,
	"first_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "error_groups_last_at_idx" ON "app"."error_groups" USING btree ("last_at");