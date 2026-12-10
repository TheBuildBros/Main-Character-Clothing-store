ALTER TABLE "coin_carousel_images" RENAME COLUMN "image_url" TO "url";
--> statement-breakpoint
ALTER TABLE "coin_carousel_images" RENAME COLUMN "alt_text" TO "alt";
--> statement-breakpoint
ALTER TABLE "coin_carousel_images" ALTER COLUMN "alt" SET DEFAULT 'Main Character coin photograph';
--> statement-breakpoint
ALTER TABLE "coin_carousel_images" ALTER COLUMN "storage_path" SET DEFAULT '';
