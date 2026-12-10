import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  serial,
  varchar,
  text,
  boolean,
  integer,
  jsonb,
  timestamp,
  primaryKey,
  foreignKey,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["user", "admin"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("open_id", { length: 64 }).notNull().unique(),
  name: text("name").notNull(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  phone: varchar("phone", { length: 20 }),
  passwordHash: text("password_hash").notNull(),
  emailVerified: boolean("email_verified").default(true).notNull(),
  role: roleEnum("role").default("user").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  lastSignedIn: timestamp("last_signed_in").defaultNow().notNull(),
});

export const otpCodes = pgTable("otp_codes", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  purpose: varchar("purpose", { length: 20 }).notNull(),
  codeHash: text("code_hash").notNull(),
  attempts: integer("attempts").default(0).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;

export const productCategoryEnum = pgEnum("product_category", [
  "jeans",
  "other-bottoms",
  "shirt",
  "t-shirt",
  "jersey",
  "jacket",
  "shacket",
  "accessories",
  "knitwear",
]);

export const productSizeEnum = pgEnum("product_size", [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "ONE",
  "28",
  "30",
  "32",
  "34",
  "36",
]);

export const productTagEnum = pgEnum("product_tag", [
  "new-drop",
  "flash-sale",
  "limited-edition",
  "bestseller",
]);

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 40 }).notNull().unique(),
  label: varchar("label", { length: 80 }).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  name: varchar("name", { length: 200 }).notNull(),
  category: productCategoryEnum("category").notNull(),
  color: varchar("color", { length: 60 }).notNull(),
  colorHex: varchar("color_hex", { length: 9 }),
  description: text("description"),
  careInstructions: text("care_instructions"),
  replacementPolicy: text("replacement_policy"),
  returnPolicy: text("return_policy"),
  sizeGuide: text("size_guide"),
  pricePaise: integer("price_paise").notNull(),
  compareAtPricePaise: integer("compare_at_price_paise"),
  imageUrl: text("image_url"),
  isPublished: boolean("is_published").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const productSizes = pgTable(
  "product_sizes",
  {
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    variantId: integer("variant_id")
      .notNull()
      .references(() => productVariants.id, {
        onDelete: "cascade",
      }),
    size: productSizeEnum("size").notNull(),
    stock: integer("stock").default(0).notNull(),
    lowStockThreshold: integer("low_stock_threshold").default(5).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.variantId, table.size] }),
    index("product_sizes_product_id_idx").on(table.productId),
    check("product_sizes_stock_nonnegative", sql`${table.stock} >= 0`),
  ]
);

export const productTags = pgTable(
  "product_tags",
  {
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    tag: productTagEnum("tag").notNull(),
  },
  (table) => [primaryKey({ columns: [table.productId, table.tag] })]
);

export const productImages = pgTable(
  "product_images",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: varchar("alt", { length: 200 }),
    position: integer("position").default(0).notNull(),
  },
  (table) => [
    uniqueIndex("product_images_product_position_idx").on(
      table.productId,
      table.position
    ),
  ]
);

export type Product = typeof products.$inferSelect;
export type ProductSize = typeof productSizes.$inferSelect;
export type ProductTag = typeof productTags.$inferSelect;

export const addressTypeEnum = pgEnum("address_type", ["home", "work"]);

export const addresses = pgTable(
  "addresses",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fullName: varchar("full_name", { length: 80 }).notNull(),
    phone: varchar("phone", { length: 10 }).notNull(),
    pincode: varchar("pincode", { length: 6 }).notNull(),
    city: varchar("city", { length: 80 }).notNull(),
    state: varchar("state", { length: 80 }).notNull(),
    line1: varchar("line1", { length: 200 }).notNull(),
    line2: varchar("line2", { length: 200 }),
    landmark: varchar("landmark", { length: 200 }),
    addressType: addressTypeEnum("address_type").default("home").notNull(),
    isDefault: boolean("is_default").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("addresses_user_id_idx").on(table.userId),
    uniqueIndex("addresses_user_default_idx")
      .on(table.userId)
      .where(sql`${table.isDefault} = true`),
  ]
);

export type Address = typeof addresses.$inferSelect;

export const carts = pgTable("carts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const cartItems = pgTable(
  "cart_items",
  {
    id: serial("id").primaryKey(),
    cartId: integer("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    color: varchar("color", { length: 60 }),
    size: productSizeEnum("size").notNull(),
    quantity: integer("quantity").notNull(),
    addedAt: timestamp("added_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("cart_items_cart_product_color_size_idx").on(
      table.cartId,
      table.productId,
      table.color,
      table.size
    ),
    check(
      "cart_items_quantity_range",
      sql`${table.quantity} >= 1 AND ${table.quantity} <= 10`
    ),
  ]
);

export type Cart = typeof carts.$inferSelect;
export type CartItem = typeof cartItems.$inferSelect;

export const wishlistItems = pgTable(
  "wishlist_items",
  {
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.productId] }),
    index("wishlist_items_product_id_idx").on(table.productId),
  ]
);

export type WishlistItem = typeof wishlistItems.$inferSelect;

export const orderStatusEnum = pgEnum("order_status", [
  "pending_payment",
  "placed",
  "paid",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "cod",
  "upi",
  "razorpay",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "created",
  "authorized",
  "captured",
  "failed",
  "refunded",
  "cod_pending",
  "cod_collected",
]);

export type OrderShippingAddressSnapshot = {
  fullName: string;
  phone: string;
  pincode: string;
  city: string;
  state: string;
  line1: string;
  line2?: string | null;
  landmark?: string | null;
  addressType: "home" | "work";
};

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    orderNumber: varchar("order_number", { length: 20 }).notNull().unique(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    status: orderStatusEnum("status").notNull(),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),
    subtotalPaise: integer("subtotal_paise").notNull(),
    shippingPaise: integer("shipping_paise").default(0).notNull(),
    discountPaise: integer("discount_paise").default(0).notNull(),
    totalPaise: integer("total_paise").notNull(),
    shippingAddress: jsonb("shipping_address")
      .$type<OrderShippingAddressSnapshot>()
      .notNull(),
    courierName: varchar("courier_name", { length: 80 }),
    trackingNumber: varchar("tracking_number", { length: 64 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("orders_user_id_idx").on(table.userId),
    index("orders_status_idx").on(table.status),
    check("orders_subtotal_paise_nonnegative", sql`${table.subtotalPaise} >= 0`),
    check("orders_shipping_paise_nonnegative", sql`${table.shippingPaise} >= 0`),
    check("orders_discount_paise_nonnegative", sql`${table.discountPaise} >= 0`),
    check("orders_total_paise_nonnegative", sql`${table.totalPaise} >= 0`),
  ]
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    productName: varchar("product_name", { length: 200 }).notNull(),
    productSlug: varchar("product_slug", { length: 120 }).notNull(),
    size: productSizeEnum("size").notNull(),
    quantity: integer("quantity").notNull(),
    unitPricePaise: integer("unit_price_paise").notNull(),
    lineTotalPaise: integer("line_total_paise").notNull(),
  },
  (table) => [
    index("order_items_order_id_idx").on(table.orderId),
    check(
      "order_items_quantity_range",
      sql`${table.quantity} >= 1 AND ${table.quantity} <= 10`
    ),
    check(
      "order_items_unit_price_paise_nonnegative",
      sql`${table.unitPricePaise} >= 0`
    ),
    check(
      "order_items_line_total_paise_nonnegative",
      sql`${table.lineTotalPaise} >= 0`
    ),
  ]
);

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: orderStatusEnum("from_status"),
    toStatus: orderStatusEnum("to_status").notNull(),
    changedByUserId: integer("changed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    note: varchar("note", { length: 300 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("order_status_history_order_id_idx").on(table.orderId)]
);

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    provider: paymentMethodEnum("provider").notNull(),
    providerOrderId: varchar("provider_order_id", { length: 100 }).unique(),
    providerPaymentId: varchar("provider_payment_id", { length: 100 }).unique(),
    amountPaise: integer("amount_paise").notNull(),
    status: paymentStatusEnum("status").notNull(),
    rawResponse: jsonb("raw_response").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("payments_order_id_idx").on(table.orderId),
    check("payments_amount_paise_nonnegative", sql`${table.amountPaise} >= 0`),
  ]
);

export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderStatusHistory = typeof orderStatusHistory.$inferSelect;
export type Payment = typeof payments.$inferSelect;

export const adminAccounts = pgTable(
  "admin_accounts",
  {
    userId: integer("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    username: varchar("username", { length: 40 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    lastLoginAt: timestamp("last_login_at"),
    failedAttempts: integer("failed_attempts").default(0).notNull(),
    lockedUntil: timestamp("locked_until"),
  },
  (table) => [
    uniqueIndex("admin_accounts_username_idx").on(table.username),
    check(
      "admin_accounts_username_format",
      sql`${table.username} ~ '^[a-z0-9_]{3,40}$'`
    ),
  ]
);

export type AdminAccount = typeof adminAccounts.$inferSelect;

export const adminAuditLog = pgTable(
  "admin_audit_log",
  {
    id: serial("id").primaryKey(),
    actorUserId: integer("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: varchar("action", { length: 80 }).notNull(),
    targetType: varchar("target_type", { length: 40 }).notNull(),
    targetId: varchar("target_id", { length: 64 }).notNull(),
    details: jsonb("details").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("admin_audit_log_created_at_idx").on(table.createdAt),
    index("admin_audit_log_target_idx").on(table.targetType, table.targetId),
  ]
);

export type AdminAuditLog = typeof adminAuditLog.$inferSelect;

export const stockReasonEnum = pgEnum("stock_reason", [
  "order",
  "restock",
  "return",
  "manual_adjustment",
]);

export const stockMovements = pgTable(
  "stock_movements",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    size: productSizeEnum("size").notNull(),
    change: integer("change").notNull(),
    reason: stockReasonEnum("reason").notNull(),
    referenceId: varchar("reference_id", { length: 64 }),
    createdByUserId: integer("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("stock_movements_product_size_idx").on(table.productId, table.size),
    check("stock_movements_change_nonzero", sql`${table.change} <> 0`),
  ]
);

export type StockMovement = typeof stockMovements.$inferSelect;

export const heroCarouselImages = pgTable(
  "hero_carousel_images",
  {
    id: serial("id").primaryKey(),
    url: text("url").notNull(),
    alt: varchar("alt", { length: 200 })
      .default("Main Character product photograph")
      .notNull(),
    position: integer("position").default(0).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("hero_carousel_images_position_idx").on(table.position),
  ]
);

export type HeroCarouselImage = typeof heroCarouselImages.$inferSelect;

export const siteSettings = pgTable("site_settings", {
  key: varchar("key", { length: 80 }).primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  updatedByUserId: integer("updated_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
});

export type SiteSetting = typeof siteSettings.$inferSelect;

export const productVariants = pgTable(
  "product_variants",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    color: varchar("color", { length: 60 }).notNull(),
    colorHex: varchar("color_hex", { length: 9 }),
    position: integer("position").default(0).notNull(),
    isPublished: boolean("is_published").default(true).notNull(),
  },
  (table) => [
    uniqueIndex("product_variants_product_color_idx").on(
      table.productId,
      table.color
    ),
  ]
);

export type ProductVariant = typeof productVariants.$inferSelect;

export const coinCarouselImages = pgTable(
  "coin_carousel_images",
  {
    id: serial("id").primaryKey(),
    url: text("url").notNull(),
    storagePath: text("storage_path").default("").notNull(),
    alt: varchar("alt", { length: 200 })
      .default("Main Character coin photograph")
      .notNull(),
    position: integer("position").default(0).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("coin_carousel_images_active_position_idx").on(
      table.isActive,
      table.position
    ),
  ]
);

export type CoinCarouselImage = typeof coinCarouselImages.$inferSelect;
