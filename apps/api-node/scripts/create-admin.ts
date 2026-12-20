/**
 * Creates an admin account, or gives an existing account the Admin role.
 *
 *   npm run admin:create -- you@example.com "YourPassw0rd" "Your Name"
 *
 * The password must be at least 8 characters and contain a number (same rule as sign-up).
 * For an existing account the password is left unchanged; only the Admin role is added.
 */
import bcrypt from "bcryptjs";
import { db } from "../src/db";
import { id } from "../src/lib/core";

async function main() {
  const [email, password, ...nameParts] = process.argv.slice(2);
  const fullName = nameParts.join(" ").trim() || "Administrator";
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error('Usage: npm run admin:create -- you@example.com "Passw0rd123" "Your Name"');

  const normalizedEmail = email.toUpperCase();
  let role = await db.aspNetRoles.findFirst({ where: { NormalizedName: "ADMIN" } });
  if (!role) {
    role = await db.aspNetRoles.create({ data: { Id: id(), Name: "Admin", NormalizedName: "ADMIN", ConcurrencyStamp: id() } });
    console.log("Created the Admin role.");
  }

  const existing = await db.aspNetUsers.findFirst({ where: { NormalizedEmail: normalizedEmail } });
  if (existing) {
    await db.aspNetUserRoles.upsert({
      where: { UserId_RoleId: { UserId: existing.Id, RoleId: role.Id } },
      create: { UserId: existing.Id, RoleId: role.Id }, update: {},
    });
    console.log(`${email} already existed. It now has the Admin role (password unchanged).`);
    return;
  }

  if (!password || password.length < 8 || !/\d/.test(password)) throw new Error("Password must be at least 8 characters and contain a number.");
  const userId = id();
  await db.$transaction(async (tx) => {
    await tx.aspNetUsers.create({ data: {
      Id: userId, UserName: email, NormalizedUserName: normalizedEmail, Email: email, NormalizedEmail: normalizedEmail,
      EmailConfirmed: true, PasswordHash: await bcrypt.hash(password, 12), SecurityStamp: id(), ConcurrencyStamp: id(),
      PhoneNumberConfirmed: false, TwoFactorEnabled: false, LockoutEnabled: true, AccessFailedCount: 0,
    } });
    await tx.aspNetUserRoles.create({ data: { UserId: userId, RoleId: role!.Id } });
    await tx.aspNetUserClaims.create({ data: { UserId: userId, ClaimType: "full_name", ClaimValue: fullName } });
  });
  console.log(`Admin account created for ${email}. Sign in at http://localhost:3000/admin/login`);
}

main()
  .catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; })
  .finally(() => db.$disconnect());
