/**
 * Creates the admin sign-in, or resets it if it already exists.
 *
 *   npm run admin:setup                      → username "admin", password "admin123"
 *   npm run admin:setup -- myname MyPass123  → your own username and password
 *   npm run admin:setup -- --if-missing      → only create it when no admin account exists yet
 *
 * Change the password after the first sign-in: Admin console → My account.
 */
import bcrypt from "bcryptjs";
import { db } from "../src/db";
import { id } from "../src/lib/core";

async function main() {
  const args = process.argv.slice(2);
  const ifMissing = args.includes("--if-missing");
  const [username = "admin", password = "admin123"] = args.filter((arg) => !arg.startsWith("--"));
  if (!/^[A-Za-z0-9._@-]{3,50}$/.test(username)) throw new Error("Usernames need 3–50 letters, numbers, dots, dashes, underscores or @.");
  if (password.length < 8 || !/\d/.test(password)) throw new Error("Passwords need at least 8 characters and a number.");

  let role = await db.aspNetRoles.findFirst({ where: { NormalizedName: "ADMIN" } });
  role ??= await db.aspNetRoles.create({ data: { Id: id(), Name: "Admin", NormalizedName: "ADMIN", ConcurrencyStamp: id() } });
  if (ifMissing && await db.aspNetUserRoles.count({ where: { RoleId: role.Id } }) > 0) {
    console.log("An admin account already exists. Sign-in details were not changed.");
    return;
  }

  const key = username.toUpperCase();
  const existing = await db.aspNetUsers.findFirst({ where: { OR: [{ NormalizedUserName: key }, { NormalizedEmail: key }] } });
  const hash = await bcrypt.hash(password, 12);
  const userId = existing?.Id ?? id();
  await db.$transaction(async (tx) => {
    if (existing) {
      await tx.aspNetUsers.update({ where: { Id: existing.Id }, data: { PasswordHash: hash, SecurityStamp: id(), LockoutEnd: null, AccessFailedCount: 0 } });
    } else {
      await tx.aspNetUsers.create({ data: {
        Id: userId, UserName: username, NormalizedUserName: key, Email: null, NormalizedEmail: null, EmailConfirmed: true,
        PasswordHash: hash, SecurityStamp: id(), ConcurrencyStamp: id(), PhoneNumberConfirmed: false, TwoFactorEnabled: false,
        LockoutEnabled: true, AccessFailedCount: 0 } });
      await tx.aspNetUserClaims.create({ data: { UserId: userId, ClaimType: "full_name", ClaimValue: "Administrator" } });
    }
    await tx.aspNetUserRoles.upsert({ where: { UserId_RoleId: { UserId: userId, RoleId: role!.Id } },
      create: { UserId: userId, RoleId: role!.Id }, update: {} });
  });
  console.log(`${existing ? "Reset" : "Created"} the admin sign-in → username: ${username}  password: ${password}`);
  console.log("Sign in at http://localhost:3000/admin/login, then change the password under My account.");
}

main()
  .catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; })
  .finally(() => db.$disconnect());
