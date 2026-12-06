import bcrypt from "bcryptjs";

async function main() {
  const password = process.argv[2];

  if (!password) {
    console.error("Usage: tsx scripts/hash-admin-password.ts <password>");
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 12);
  console.log(hash);
  process.exit(0);
}

main().catch(() => {
  console.error("Failed to hash password.");
  process.exit(1);
});
