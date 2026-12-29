import { beforeEach, describe, expect, it, vi } from "vitest";

import { deleteUserAccount } from "@/lib/account";
import { deleteStoredUserFiles } from "@/lib/r2";

const { transaction } = vi.hoisted(() => ({ transaction: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: transaction } }));
vi.mock("@/lib/r2", () => ({ deleteStoredUserFiles: vi.fn() }));

const tx = {
  item: { deleteMany: vi.fn() },
  user: { delete: vi.fn() },
  verificationToken: { deleteMany: vi.fn() },
};

describe("deleteUserAccount", () => {
  beforeEach(() => {
    tx.user.delete.mockResolvedValue({ email: "a@example.com" });
    transaction.mockImplementation((run: (client: typeof tx) => Promise<void>) => run(tx));
  });

  it("deletes the user's files after the account", async () => {
    await deleteUserAccount("user-1");

    expect(tx.user.delete).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ where: { id: "user-1" } }),
    );
    expect(deleteStoredUserFiles).toHaveBeenCalledExactlyOnceWith("user-1");
    expect(deleteStoredUserFiles).toHaveBeenCalledAfter(tx.user.delete);
  });

  it("keeps the files when the account can't be deleted", async () => {
    tx.user.delete.mockRejectedValue(new Error("db down"));

    await expect(deleteUserAccount("user-1")).rejects.toThrow("db down");
    expect(deleteStoredUserFiles).not.toHaveBeenCalled();
  });
});
