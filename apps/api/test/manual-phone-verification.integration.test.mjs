import "reflect-metadata";

import { randomInt, randomUUID } from "node:crypto";

import { createPrismaClient } from "@repo/db";
import { PrismaAdminPhoneVerificationsRepository } from "@/admin/repositories/prisma-admin-phone-verifications.repository.js";
import { PrismaManualPhoneVerificationRepository } from "@/phone-verification/repositories/prisma-manual-phone-verification.repository.js";

const databaseUrl = process.env.PHONE_VERIFICATION_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest("manual phone verification enforces PostgreSQL constraints, history, and approval lifecycle", async () => {
  const client = createPrismaClient(databaseUrl);
  const adminId = randomUUID();
  const adminSessionId = randomUUID();
  const grantId = randomUUID();
  const userId = randomUUID();
  const otherUserId = randomUUID();
  const principal = { userId: adminId, adminSessionId };
  const rollback = new Error("rollback test fixtures");

  try {
    await client.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO "users" ("id", "email", "status", "email_verified_at", "updated_at")
        VALUES
          (${adminId}::uuid, ${`admin-${adminId}@example.com`}, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${userId}::uuid, ${`user-${userId}@example.com`}, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${otherUserId}::uuid, ${`other-${otherUserId}@example.com`}, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
      await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${adminId}::uuid, 'ADMIN'), (${userId}::uuid, 'OWNER')
      `;
      await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${adminSessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes')
      `;
      await tx.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "country_code", "state_code", "city_name", "granted_by")
        VALUES (${grantId}::uuid, ${adminId}::uuid, 'USER_SUPPORT', 'CITY', 'IN', 'PB', 'Pathankot', ${adminId}::uuid)
      `;

      const wrapper = {
        $transaction: (callback) => callback(tx),
        $queryRaw: (...args) => tx.$queryRaw(...args),
        user: tx.user,
        phoneVerificationRequest: tx.phoneVerificationRequest,
        auditLog: tx.auditLog,
      };
      const userRepo = new PrismaManualPhoneVerificationRepository({ client: wrapper });
      const adminRepo = new PrismaAdminPhoneVerificationsRepository({ client: wrapper });

      const submitted = await userRepo.submit(userId, "98765 43210");
      expect(submitted.status).toBe("PENDING");
      expect(submitted.phoneNumberNormalized).toBe("+919876543210");
      expect(submitted.activeRequestId).toBeTruthy();

      // Duplicate pending by same user or another user for same normalized phone fails
      await expect(userRepo.submit(userId, "+919876543211")).rejects.toMatchObject({ code: "CONFLICT" });
      await expect(userRepo.submit(otherUserId, "+919876543210")).rejects.toMatchObject({ code: "CONFLICT" });

      // CITY-scoped USER_SUPPORT grant cannot list or approve
      expect(await adminRepo.list(principal, { page: 1, pageSize: 20 })).toEqual([]);
      await expect(adminRepo.approve(principal, submitted.activeRequestId)).rejects.toMatchObject({
        code: "NOT_FOUND",
      });

      // Upgrade grant to GLOBAL USER_SUPPORT
      await tx.$executeRaw`
        UPDATE "admin_access_scopes"
        SET "scope_type" = 'GLOBAL', "country_code" = NULL, "state_code" = NULL, "city_name" = NULL
        WHERE "id" = ${grantId}::uuid
      `;

      const queue = await adminRepo.list(principal, { status: "PENDING", q: "98765", page: 1, pageSize: 20 });
      expect(queue.some((item) => item.id === submitted.activeRequestId)).toBe(true);

      // Admin rejects with reason
      const rejected = await adminRepo.reject(principal, submitted.activeRequestId, "Unreachable");
      expect(rejected.status).toBe("REJECTED");
      expect(rejected.rejectionReason).toBe("Unreachable");

      const statusAfterReject = await userRepo.getStatus(userId);
      expect(statusAfterReject.status).toBe("REJECTED");
      expect(statusAfterReject.rejectionReason).toBe("Unreachable");

      // User resubmits and admin approves
      const resubmitted = await userRepo.submit(userId, "9876543210");
      const approved = await adminRepo.approve(principal, resubmitted.activeRequestId);
      expect(approved.status).toBe("VERIFIED");

      // Re-approving same request fails safely
      await expect(adminRepo.approve(principal, resubmitted.activeRequestId)).rejects.toMatchObject({
        code: "NOT_FOUND",
      });

      const verifiedUser = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      expect(verifiedUser.phone).toBe("+919876543210");
      expect(verifiedUser.phoneVerificationStatus).toBe("VERIFIED");
      expect(verifiedUser.phoneVerifiedById).toBe(adminId);
      expect(verifiedUser.phoneVerifiedAt).not.toBeNull();

      // Another user cannot claim already-verified number
      await expect(userRepo.submit(otherUserId, "+919876543210")).rejects.toMatchObject({ code: "CONFLICT" });

      // Changing verified number invalidates previous verification and preserves history
      const changed = await userRepo.submit(userId, "9876543212");
      expect(changed.status).toBe("PENDING");
      expect(changed.verifiedAt).toBeNull();
      const invalidatedUser = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      expect(invalidatedUser.phone).toBeNull();
      expect(invalidatedUser.phoneVerifiedAt).toBeNull();
      expect(invalidatedUser.phoneVerifiedById).toBeNull();

      // Cancel pending request
      const cancelled = await userRepo.cancelPending(userId);
      expect(cancelled.status).toBe("CANCELLED");
      expect(cancelled.userStatus).toBe("NOT_SUBMITTED");

      const history = await userRepo.getHistory(userId, 1, 10);
      expect(history.items.map((item) => item.status)).toEqual(["CANCELLED", "VERIFIED", "REJECTED"]);

      const auditActions = (
        await tx.auditLog.findMany({
          where: { entityType: "PHONE_VERIFICATION_REQUEST" },
          select: { action: true },
        })
      ).map((entry) => entry.action);
      expect(auditActions).toEqual(
        expect.arrayContaining([
          "PHONE_VERIFICATION_SUBMITTED",
          "ADMIN_PHONE_VERIFICATION_LIST_VIEWED",
          "ADMIN_PHONE_VERIFICATION_REJECTED",
          "ADMIN_PHONE_VERIFICATION_APPROVED",
          "PHONE_VERIFICATION_CANCELLED",
        ]),
      );

      throw rollback;
    });
  } catch (error) {
    if (error !== rollback) throw error;
  } finally {
    await client.$disconnect();
  }
});

databaseTest("concurrent submissions by different users allow only one pending request per phone", async () => {
  const client = createPrismaClient(databaseUrl);
  const firstUserId = randomUUID();
  const secondUserId = randomUUID();
  const sharedPhone = `+9198${String(randomInt(0, 100_000_000)).padStart(8, "0")}`;

  try {
    await client.$executeRaw`
      INSERT INTO "users" ("id", "email", "status", "email_verified_at", "updated_at")
      VALUES
        (${firstUserId}::uuid, ${`first-${firstUserId}@example.com`}, 'ACTIVE', statement_timestamp(), statement_timestamp()),
        (${secondUserId}::uuid, ${`second-${secondUserId}@example.com`}, 'ACTIVE', statement_timestamp(), statement_timestamp())
    `;

    const userRepo = new PrismaManualPhoneVerificationRepository({ client });
    const results = await Promise.allSettled([
      userRepo.submit(firstUserId, sharedPhone),
      userRepo.submit(secondUserId, sharedPhone),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toMatchObject({ code: "CONFLICT" });
    expect(fulfilled[0].value).toMatchObject({
      phoneNumberNormalized: sharedPhone,
      status: "PENDING",
    });

    const requests = await client.phoneVerificationRequest.findMany({
      where: { phoneNumberNormalized: sharedPhone },
      select: { id: true, status: true },
    });
    expect(requests).toHaveLength(1);
    expect(requests[0].status).toBe("PENDING");

    const users = await client.user.findMany({
      where: { id: { in: [firstUserId, secondUserId] } },
      select: {
        id: true,
        phone: true,
        phoneVerificationStatus: true,
        phoneVerifiedAt: true,
      },
    });
    expect(users).toHaveLength(2);
    expect(users.filter((user) => user.phoneVerificationStatus === "PENDING")).toHaveLength(1);
    expect(users.filter((user) => user.phoneVerificationStatus === "NOT_SUBMITTED")).toHaveLength(1);
    expect(users.some((user) => user.phoneVerificationStatus === "VERIFIED")).toBe(false);
    expect(users.every((user) => user.phone === null && user.phoneVerifiedAt === null)).toBe(true);

    const submittedAudits = await client.auditLog.count({
      where: {
        action: "PHONE_VERIFICATION_SUBMITTED",
        entityType: "PHONE_VERIFICATION_REQUEST",
        entityId: requests[0].id,
      },
    });
    expect(submittedAudits).toBe(1);
  } finally {
    await client.auditLog.deleteMany({
      where: { actorUserId: { in: [firstUserId, secondUserId] } },
    });
    await client.phoneVerificationRequest.deleteMany({
      where: { userId: { in: [firstUserId, secondUserId] } },
    });
    await client.user.deleteMany({ where: { id: { in: [firstUserId, secondUserId] } } });
    await client.$disconnect();
  }
});

databaseTest("approval rejects a number already verified by another account", async () => {
  const client = createPrismaClient(databaseUrl);
  const adminId = randomUUID();
  const adminSessionId = randomUUID();
  const grantId = randomUUID();
  const verifiedUserId = randomUUID();
  const pendingUserId = randomUUID();
  const requestId = randomUUID();
  const principal = { userId: adminId, adminSessionId };
  const sharedPhone = `+9198${randomUUID().replaceAll("-", "").slice(0, 8)}`;

  try {
    await client.$executeRaw`
      INSERT INTO "users"
        ("id", "email", "status", "email_verified_at", "updated_at", "phone", "phone_number_normalized", "phone_verification_status")
      VALUES
        (${adminId}::uuid, ${`admin-${adminId}@example.com`}, 'ACTIVE', statement_timestamp(), statement_timestamp(), NULL, NULL, 'NOT_SUBMITTED'),
        (${verifiedUserId}::uuid, ${`verified-${verifiedUserId}@example.com`}, 'ACTIVE', statement_timestamp(), statement_timestamp(), ${sharedPhone}, ${sharedPhone}, 'VERIFIED'),
        (${pendingUserId}::uuid, ${`pending-${pendingUserId}@example.com`}, 'ACTIVE', statement_timestamp(), statement_timestamp(), NULL, ${sharedPhone}, 'PENDING')
    `;
    await txInsertAdmin(client, adminId, adminSessionId, grantId);
    await client.phoneVerificationRequest.create({
      data: {
        id: requestId,
        userId: pendingUserId,
        phoneNumber: sharedPhone,
        phoneNumberNormalized: sharedPhone,
        provider: "MANUAL",
        status: "PENDING",
      },
    });

    const adminRepo = new PrismaAdminPhoneVerificationsRepository({ client });
    await expect(adminRepo.approve(principal, requestId)).rejects.toMatchObject({ code: "CONFLICT" });

    const pendingRequest = await client.phoneVerificationRequest.findUniqueOrThrow({ where: { id: requestId } });
    expect(pendingRequest.status).toBe("PENDING");
    expect((await client.user.findUniqueOrThrow({ where: { id: pendingUserId } })).phone).toBeNull();
    expect((await client.user.findUniqueOrThrow({ where: { id: verifiedUserId } })).phone).toBe(sharedPhone);
  } finally {
    await client.phoneVerificationRequest.deleteMany({ where: { userId: pendingUserId } });
    await client.adminAccessScope.deleteMany({ where: { userId: adminId } });
    await client.refreshToken.deleteMany({ where: { userId: adminId } });
    await client.userRole.deleteMany({ where: { userId: adminId } });
    await client.user.deleteMany({ where: { id: { in: [adminId, verifiedUserId, pendingUserId] } } });
    await client.$disconnect();
  }
});

databaseTest("concurrent approvals allow only one winner", async () => {
  const client = createPrismaClient(databaseUrl);
  const adminId = randomUUID();
  const adminSessionId = randomUUID();
  const grantId = randomUUID();
  const userId = randomUUID();
  const requestId = randomUUID();
  const principal = { userId: adminId, adminSessionId };

  try {
    await client.$executeRaw`
      INSERT INTO "users" ("id", "email", "status", "email_verified_at", "updated_at")
      VALUES
        (${adminId}::uuid, ${`admin-${adminId}@example.com`}, 'ACTIVE', statement_timestamp(), statement_timestamp()),
        (${userId}::uuid, ${`user-${userId}@example.com`}, 'ACTIVE', statement_timestamp(), statement_timestamp())
    `;
    await txInsertAdmin(client, adminId, adminSessionId, grantId);
    await client.phoneVerificationRequest.create({
      data: {
        id: requestId,
        userId,
        phoneNumber: "9876543299",
        phoneNumberNormalized: "+919876543299",
        provider: "MANUAL",
        status: "PENDING",
      },
    });

    const adminRepo = new PrismaAdminPhoneVerificationsRepository({ client });
    const results = await Promise.allSettled([
      adminRepo.approve(principal, requestId),
      adminRepo.approve(principal, requestId),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toMatchObject({ code: "NOT_FOUND" });
  } finally {
    await client.phoneVerificationRequest.deleteMany({ where: { userId } });
    await client.adminAccessScope.deleteMany({ where: { userId: adminId } });
    await client.refreshToken.deleteMany({ where: { userId: adminId } });
    await client.userRole.deleteMany({ where: { userId: adminId } });
    await client.user.deleteMany({ where: { id: { in: [adminId, userId] } } });
    await client.$disconnect();
  }
});

async function txInsertAdmin(client, adminId, adminSessionId, grantId) {
  await client.$executeRaw`
    INSERT INTO "user_roles" ("user_id", "role") VALUES (${adminId}::uuid, 'ADMIN')
  `;
  await client.$executeRaw`
    INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
    VALUES (${adminSessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes')
  `;
  await client.$executeRaw`
    INSERT INTO "admin_access_scopes"
      ("id", "user_id", "permission", "scope_type", "granted_by")
    VALUES (${grantId}::uuid, ${adminId}::uuid, 'USER_SUPPORT', 'GLOBAL', ${adminId}::uuid)
  `;
}
