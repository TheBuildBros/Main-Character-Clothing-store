import "dotenv/config";
import { and, eq, ne, sql } from "drizzle-orm";
import { adminAccounts, users } from "../drizzle/schema";
import { db } from "../server/db";

const USERNAME_RE = /^[a-z0-9_]{3,40}$/;

async function main() {
  const rawEmail = process.argv[2]?.trim();
  const rawUsername = process.argv[3]?.trim();

  if (!rawEmail || !rawUsername) {
    console.error("Usage: tsx scripts/create-admin.ts <email> <username>");
    process.exit(1);
  }

  const normalizedEmail = rawEmail.toLowerCase();
  const normalizedUsername = rawUsername.toLowerCase();

  if (!USERNAME_RE.test(normalizedUsername)) {
    console.error(
      "Username must be 3 to 40 characters using only lowercase letters, digits, and underscores."
    );
    process.exit(1);
  }

  const [user] = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(sql`lower(${users.email}) = ${normalizedEmail}`)
    .limit(1);

  if (!user || user.role !== "admin") {
    console.error("Promote the user first with make-admin");
    process.exit(1);
  }

  const [existingUsername] = await db
    .select({ userId: adminAccounts.userId })
    .from(adminAccounts)
    .where(
      and(
        eq(adminAccounts.username, normalizedUsername),
        ne(adminAccounts.userId, user.id)
      )
    )
    .limit(1);

  if (existingUsername) {
    console.error("Username already in use");
    process.exit(1);
  }

  try {
    await db
      .insert(adminAccounts)
      .values({
        userId: user.id,
        username: normalizedUsername,
      })
      .onConflictDoNothing({ target: adminAccounts.userId });
  } catch (err: unknown) {
    const code =
      err && typeof err === "object" && "code" in err
        ? (err as { code?: unknown }).code
        : undefined;
    if (code === "23505") {
      console.error("Username already in use");
      process.exit(1);
    }
    throw err;
  }

  console.log(`Admin username set for ${normalizedUsername}`);
  process.exit(0);
}

main().catch((err) => {
  const msg =
    err instanceof Error
      ? err.message.split("\n")[0]
      : "Failed to create admin account";
  console.error(msg);
  process.exit(1);
});
