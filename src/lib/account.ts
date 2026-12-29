import bcrypt from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { deleteStoredUserFiles } from "@/lib/r2";
import { PASSWORD_RESET_IDENTIFIER_PREFIX } from "@/lib/tokens";
import { BCRYPT_SALT_ROUNDS } from "@/lib/validations/auth";

export type ChangePasswordResult = "changed" | "wrong-password" | "no-password";

export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<ChangePasswordResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true },
  });
  // GitHub-only accounts (or a user deleted mid-session) have no password to change
  if (!user?.password) return "no-password";

  const isValid = await bcrypt.compare(currentPassword, user.password);
  if (!isValid) return "wrong-password";

  const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
  await prisma.user.update({ where: { id: userId }, data: { password: hashedPassword } });
  return "changed";
}

// Collections, custom types, accounts and sessions go with the user (cascade deletes).
// Items are removed first: items -> item_types is ON DELETE RESTRICT, which would block the
// cascade once a user has items of their own custom types. Verification and reset tokens are
// keyed by email, so they are removed here too. Uploaded files go last, once the account is gone.
export async function deleteUserAccount(userId: string) {
  await prisma.$transaction(async (tx) => {
    await tx.item.deleteMany({ where: { userId } });
    const user = await tx.user.delete({ where: { id: userId }, select: { email: true } });
    await tx.verificationToken.deleteMany({
      where: {
        identifier: { in: [user.email, `${PASSWORD_RESET_IDENTIFIER_PREFIX}${user.email}`] },
      },
    });
  });
  await deleteStoredUserFiles(userId);
}
