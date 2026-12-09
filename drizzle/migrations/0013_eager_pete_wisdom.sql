ALTER TABLE "stock_movements" DROP CONSTRAINT "stock_movements_product_size_fk";
--> statement-breakpoint
DROP INDEX "cart_items_cart_product_size_idx";--> statement-breakpoint
ALTER TABLE "product_sizes" DROP CONSTRAINT "product_sizes_product_id_size_pk";--> statement-breakpoint
ALTER TABLE "product_sizes" ALTER COLUMN "variant_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "product_sizes" ADD CONSTRAINT "product_sizes_variant_id_size_pk" PRIMARY KEY("variant_id","size");--> statement-breakpoint
ALTER TABLE "cart_items" ADD COLUMN "color" varchar(60);--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cart_items_cart_product_color_size_idx" ON "cart_items" USING btree ("cart_id","product_id","color","size");--> statement-breakpoint
CREATE INDEX "product_sizes_product_id_idx" ON "product_sizes" USING btree ("product_id");