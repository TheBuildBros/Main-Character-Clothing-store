CREATE TABLE "hero_carousel_images" (
	"id" serial PRIMARY KEY NOT NULL,
	"url" text NOT NULL,
	"alt" varchar(200) DEFAULT 'Main Character product photograph' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "hero_carousel_images_position_idx" ON "hero_carousel_images" USING btree ("position");