CREATE TABLE "admin_accounts" (
	"user_id" integer PRIMARY KEY NOT NULL,
	"username" varchar(40) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"last_login_at" timestamp,
	"failed_attempts" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp,
	CONSTRAINT "admin_accounts_username_format" CHECK ("admin_accounts"."username" ~ '^[a-z0-9_]{3,40}$')
);
--> statement-breakpoint
ALTER TABLE "admin_accounts" ADD CONSTRAINT "admin_accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admin_accounts_username_idx" ON "admin_accounts" USING btree ("username");