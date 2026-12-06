import "dotenv/config";
import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import {
  addresses,
  orderItems,
  orders,
  orderStatusHistory,
  payments,
  products,
  productSizes,
  users,
  type OrderShippingAddressSnapshot,
} from "../drizzle/schema";
import { db } from "../server/db";

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

type OrderStatus =
  | "placed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

type PaymentMethod = "cod" | "upi" | "razorpay";
type PaymentStatus =
  | "captured"
  | "failed"
  | "refunded"
  | "cod_pending"
  | "cod_collected";

// 30 orders: 16 delivered, 4 placed, 3 packed, 2 shipped, 3 cancelled, 2 returned
const SAMPLE_STATUSES: readonly OrderStatus[] = [
  "delivered",
  "delivered",
  "cancelled",
  "delivered",
  "delivered",
  "returned",
  "delivered",
  "delivered",
  "delivered",
  "cancelled",
  "delivered",
  "delivered",
  "delivered",
  "returned",
  "delivered",
  "delivered",
  "delivered",
  "cancelled",
  "delivered",
  "delivered",
  "delivered",
  "shipped",
  "shipped",
  "packed",
  "packed",
  "packed",
  "placed",
  "placed",
  "placed",
  "placed",
];

const PAYMENT_METHODS: readonly PaymentMethod[] = ["upi", "razorpay", "cod"];
const COURIERS = ["Delhivery", "Bluedart", "Xpressbees"] as const;

function getIstParts(utcDate: Date) {
  const shifted = new Date(utcDate.getTime() + IST_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  return {
    yy: String(year).slice(-2),
    mm: String(month).padStart(2, "0"),
    dd: String(day).padStart(2, "0"),
    year,
    month,
    day,
  };
}

function getIstDayMidnightUtc(daysAgo: number): Date {
  const now = new Date();
  const { year, month, day } = getIstParts(now);
  const todayIstMidnightUtc =
    Date.UTC(year, month - 1, day, 0, 0, 0, 0) - IST_OFFSET_MS;
  return new Date(todayIstMidnightUtc - daysAgo * DAY_MS);
}

function buildStatusTrail(finalStatus: OrderStatus): OrderStatus[] {
  switch (finalStatus) {
    case "placed":
      return ["placed"];
    case "packed":
      return ["placed", "packed"];
    case "shipped":
      return ["placed", "packed", "shipped"];
    case "delivered":
      return ["placed", "packed", "shipped", "delivered"];
    case "returned":
      return ["placed", "packed", "shipped", "delivered", "returned"];
    case "cancelled":
      return ["placed", "cancelled"];
  }
}

function resolvePaymentStatus(
  method: PaymentMethod,
  orderStatus: OrderStatus
): PaymentStatus {
  if (method === "cod") {
    if (orderStatus === "delivered") return "cod_collected";
    if (orderStatus === "returned") return "refunded";
    if (orderStatus === "cancelled") return "failed";
    return "cod_pending";
  }
  if (orderStatus === "cancelled" || orderStatus === "returned") {
    return "refunded";
  }
  return "captured";
}

async function createSampleOrders() {
  const existingSample = await db
    .select({ id: orders.id })
    .from(orders)
    .where(sql`${orders.orderNumber} ~ '^MC-[0-9]{6}-S[0-9]{3}$'`)
    .limit(1);

  if (existingSample.length > 0) {
    console.error("Sample orders already exist. Run with --remove first.");
    process.exit(1);
  }

  const [customerWithAddress] = await db
    .select({
      userId: users.id,
      fullName: addresses.fullName,
      phone: addresses.phone,
      pincode: addresses.pincode,
      city: addresses.city,
      state: addresses.state,
      line1: addresses.line1,
      line2: addresses.line2,
      landmark: addresses.landmark,
      addressType: addresses.addressType,
    })
    .from(users)
    .innerJoin(addresses, eq(addresses.userId, users.id))
    .where(eq(users.role, "user"))
    .orderBy(asc(users.id), desc(addresses.isDefault), asc(addresses.id))
    .limit(1);

  if (!customerWithAddress) {
    console.error("Create a customer account first");
    process.exit(1);
  }

  const publishedProducts = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      pricePaise: products.pricePaise,
    })
    .from(products)
    .where(eq(products.isPublished, true))
    .orderBy(asc(products.id));

  if (publishedProducts.length === 0) {
    console.error("No published products found. Publish at least one product first.");
    process.exit(1);
  }

  const productIds = publishedProducts.map((p) => p.id);
  const sizeRows = await db
    .select({
      productId: productSizes.productId,
      size: productSizes.size,
    })
    .from(productSizes)
    .where(inArray(productSizes.productId, productIds));

  const sizesByProduct = new Map<number, Array<(typeof sizeRows)[number]["size"]>>();
  for (const s of sizeRows) {
    const list = sizesByProduct.get(s.productId) ?? [];
    list.push(s.size);
    sizesByProduct.set(s.productId, list);
  }

  const shippingAddress: OrderShippingAddressSnapshot = {
    fullName: customerWithAddress.fullName,
    phone: customerWithAddress.phone,
    pincode: customerWithAddress.pincode,
    city: customerWithAddress.city,
    state: customerWithAddress.state,
    line1: customerWithAddress.line1,
    line2: customerWithAddress.line2 ?? null,
    landmark: customerWithAddress.landmark ?? null,
    addressType: customerWithAddress.addressType,
  };

  const nowMs = Date.now();
  const totalToCreate = 30;

  await db.transaction(async (tx) => {
    for (let i = 0; i < totalToCreate; i += 1) {
      const daysAgo = totalToCreate - 1 - i; // 29 down to 0 (today)
      const istMidnightUtc = getIstDayMidnightUtc(daysAgo);

      // Spread timestamps across the day (10:00–20:00 IST), never in the future for today
      const offsetHours = 10 + (i % 10);
      const offsetMinutes = (i * 17) % 60;
      const desiredMs =
        istMidnightUtc.getTime() + (offsetHours * 60 + offsetMinutes) * 60 * 1000;
      const createdAt = new Date(
        daysAgo === 0 ? Math.min(desiredMs, nowMs - 5 * 60 * 1000) : desiredMs
      );

      const istParts = getIstParts(createdAt);
      const seq = String(i + 1).padStart(3, "0");
      const orderNumber = `MC-${istParts.yy}${istParts.mm}${istParts.dd}-S${seq}`;

      const status = SAMPLE_STATUSES[i];
      const paymentMethod = PAYMENT_METHODS[i % PAYMENT_METHODS.length];

      // Pick 1–3 distinct products per order
      const lineCount = Math.min(1 + (i % 3), publishedProducts.length);
      const lineItems: Array<{
        productId: number;
        productName: string;
        productSlug: string;
        size: (typeof sizeRows)[number]["size"];
        quantity: number;
        unitPricePaise: number;
        lineTotalPaise: number;
      }> = [];

      let subtotalPaise = 0;
      for (let j = 0; j < lineCount; j += 1) {
        const prod = publishedProducts[(i * 2 + j) % publishedProducts.length];
        const availableSizes = sizesByProduct.get(prod.id);
        const pickedSize =
          availableSizes && availableSizes.length > 0
            ? availableSizes[(i + j) % availableSizes.length]
            : "M";
        const quantity = j === 0 && i % 4 === 0 ? 2 : 1;
        const lineTotalPaise = prod.pricePaise * quantity;
        subtotalPaise += lineTotalPaise;
        lineItems.push({
          productId: prod.id,
          productName: prod.name,
          productSlug: prod.slug,
          size: pickedSize,
          quantity,
          unitPricePaise: prod.pricePaise,
          lineTotalPaise,
        });
      }

      const shippingPaise = subtotalPaise >= 299900 ? 0 : 9900;
      const discountPaise = 0;
      const totalPaise = subtotalPaise + shippingPaise - discountPaise;

      const hasShipment =
        status === "shipped" || status === "delivered" || status === "returned";
      const courierName = hasShipment ? COURIERS[i % COURIERS.length] : null;
      const trackingNumber = hasShipment
        ? `SMP${istParts.yy}${istParts.mm}${seq}`
        : null;

      const [insertedOrder] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: customerWithAddress.userId,
          status,
          paymentMethod,
          subtotalPaise,
          shippingPaise,
          discountPaise,
          totalPaise,
          shippingAddress,
          courierName,
          trackingNumber,
          createdAt,
          updatedAt: createdAt,
        })
        .returning({ id: orders.id });

      await tx.insert(orderItems).values(
        lineItems.map((item) => ({
          orderId: insertedOrder.id,
          productId: item.productId,
          productName: item.productName,
          productSlug: item.productSlug,
          size: item.size,
          quantity: item.quantity,
          unitPricePaise: item.unitPricePaise,
          lineTotalPaise: item.lineTotalPaise,
        }))
      );

      const trail = buildStatusTrail(status);
      for (let stepIdx = 0; stepIdx < trail.length; stepIdx += 1) {
        const stepTime = new Date(
          Math.min(createdAt.getTime() + stepIdx * 2 * 60 * 60 * 1000, nowMs)
        );
        await tx.insert(orderStatusHistory).values({
          orderId: insertedOrder.id,
          fromStatus: stepIdx === 0 ? null : trail[stepIdx - 1],
          toStatus: trail[stepIdx],
          changedByUserId: null,
          note: stepIdx === 0 ? "Sample order created" : null,
          createdAt: stepTime,
        });
      }

      const paymentStatus = resolvePaymentStatus(paymentMethod, status);
      const isOnline = paymentMethod !== "cod";
      await tx.insert(payments).values({
        orderId: insertedOrder.id,
        provider: paymentMethod,
        providerOrderId: isOnline ? `sample_ord_${orderNumber}` : null,
        providerPaymentId:
          isOnline && (paymentStatus === "captured" || paymentStatus === "refunded")
            ? `sample_pay_${orderNumber}`
            : null,
        amountPaise: totalPaise,
        status: paymentStatus,
        rawResponse: null,
        createdAt,
        updatedAt: createdAt,
      });
    }
  });

  console.log(`Created ${totalToCreate} sample orders`);
}

async function removeSampleOrders() {
  const removedCount = await db.transaction(async (tx) => {
    const matching = await tx
      .select({ id: orders.id })
      .from(orders)
      .where(sql`${orders.orderNumber} ~ '^MC-[0-9]{6}-S[0-9]{3}$'`);

    if (matching.length === 0) {
      return 0;
    }

    const ids = matching.map((r) => r.id);

    // payments.order_id has ON DELETE RESTRICT, so remove child payments first
    await tx.delete(payments).where(inArray(payments.orderId, ids));
    await tx.delete(orders).where(inArray(orders.id, ids));

    return ids.length;
  });

  console.log(`Removed ${removedCount} sample orders`);
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to run sample order seed in production.");
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const hasCreate = args.includes("--create");
  const hasRemove = args.includes("--remove");

  if ((hasCreate && hasRemove) || (!hasCreate && !hasRemove) || args.length !== 1) {
    console.error("Usage: tsx scripts/seed-sample-orders.ts --create | --remove");
    process.exit(1);
  }

  if (hasCreate) {
    await createSampleOrders();
  } else {
    await removeSampleOrders();
  }
  process.exit(0);
}

main().catch((err) => {
  const msg =
    err instanceof Error ? err.message.split("\n")[0] : "Sample order script failed";
  console.error(msg);
  process.exit(1);
});
