import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { ConflictException, HttpException } from "@nestjs/common";
import { createPrismaClient } from "@repo/db";
import { PrismaPhoneVerificationRepository } from "@/modules/auth/repositories/prisma-phone-verification.repository.js";

const databaseUrl = process.env.PHONE_OTP_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "enforces phone OTP lifecycle and shared request limits",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const firstUser = randomUUID();
    const secondUser = randomUUID();
    const thirdUser = randomUUID();
    const fourthUser = randomUUID();
    const firstRequest = randomUUID();
    const secondRequest = randomUUID();
    const lockedRequest = randomUUID();
    const phone = "+919876543210";
    const secondPhone = "+919876543211";
    const key = Buffer.alloc(32, 7);
    const rollback = new Error("rollback test fixtures");

    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${firstUser}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${secondUser}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${thirdUser}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${fourthUser}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          const repository = new PrismaPhoneVerificationRepository({
            client: { $transaction: (callback) => callback(tx), otpRequest: tx.otpRequest },
          });
          await repository.createRequest(firstUser, firstRequest, phone, "123456", key);
          const stored = await tx.otpRequest.findUniqueOrThrow({ where: { id: firstRequest } });
          expect(stored.codeHash).not.toContain("123456");
          expect(stored.whatsappOptInAt).toBeInstanceOf(Date);
          expect(stored.whatsappOptInVersion).toBe("whatsapp-phone-verification-v1");
          await expect(
            repository.createRequest(secondUser, randomUUID(), phone, "111111", key),
          ).rejects.toBeInstanceOf(HttpException);
          await expect(
            repository.verifyRequest(secondUser, firstRequest, "123456", key),
          ).resolves.toBe("invalid");
          await expect(
            repository.verifyRequest(firstUser, firstRequest, "123457", key),
          ).resolves.toBe("invalid");
          expect(
            (await tx.otpRequest.findUniqueOrThrow({ where: { id: firstRequest } })).attemptCount,
          ).toBe(1);

          await tx.$executeRaw`
        UPDATE "otp_requests" SET "created_at" = statement_timestamp() - INTERVAL '61 seconds'
        WHERE "id" = ${firstRequest}::uuid
      `;
          await repository.createRequest(firstUser, secondRequest, phone, "654321", key);
          expect(
            (await tx.otpRequest.findUniqueOrThrow({ where: { id: firstRequest } })).status,
          ).toBe("EXPIRED");
          await expect(
            repository.verifyRequest(firstUser, firstRequest, "123456", key),
          ).resolves.toBe("invalid");
          await expect(
            repository.verifyRequest(firstUser, secondRequest, "654321", key),
          ).resolves.toBe("verified");
          const verified = await tx.user.findUniqueOrThrow({ where: { id: firstUser } });
          expect(verified.phone).toBe(phone);
          expect(verified.phoneVerifiedAt).toBeInstanceOf(Date);
          const consumed = await tx.otpRequest.findUniqueOrThrow({ where: { id: secondRequest } });
          expect(consumed.status).toBe("VERIFIED");
          expect(consumed.codeHash).toBeNull();
          await expect(
            repository.verifyRequest(firstUser, secondRequest, "654321", key),
          ).rejects.toBeInstanceOf(ConflictException);
          await expect(
            repository.createRequest(firstUser, randomUUID(), secondPhone, "111111", key),
          ).rejects.toBeInstanceOf(ConflictException);
          const audit = await tx.auditLog.findFirstOrThrow({
            where: { actorUserId: firstUser, action: "PHONE_VERIFIED" },
          });
          expect(audit.metadata).toEqual({ provider: "WHATSAPP" });

          await repository.createRequest(secondUser, lockedRequest, secondPhone, "222222", key);
          for (let attempt = 0; attempt < 5; attempt++) {
            await expect(
              repository.verifyRequest(secondUser, lockedRequest, "000000", key),
            ).resolves.toBe("invalid");
          }
          const locked = await tx.otpRequest.findUniqueOrThrow({ where: { id: lockedRequest } });
          expect(locked.status).toBe("LOCKED");
          expect(locked.attemptCount).toBe(5);
          expect(locked.codeHash).toBeNull();
          await expect(
            repository.verifyRequest(secondUser, lockedRequest, "222222", key),
          ).resolves.toBe("invalid");
          await tx.$executeRaw`
        UPDATE "otp_requests" SET "created_at" = statement_timestamp() - INTERVAL '61 seconds'
        WHERE "id" = ${lockedRequest}::uuid
      `;
          const expiredRequest = randomUUID();
          await repository.createRequest(secondUser, expiredRequest, secondPhone, "333333", key);
          await tx.$executeRaw`
        UPDATE "otp_requests" SET "expires_at" = statement_timestamp() - INTERVAL '1 second'
        WHERE "id" = ${expiredRequest}::uuid
      `;
          await expect(
            repository.verifyRequest(secondUser, expiredRequest, "333333", key),
          ).resolves.toBe("invalid");
          const expired = await tx.otpRequest.findUniqueOrThrow({ where: { id: expiredRequest } });
          expect(expired.status).toBe("EXPIRED");
          expect(expired.codeHash).toBeNull();

          for (let attempt = 0; attempt < 5; attempt++) {
            await tx.$executeRaw`
          INSERT INTO "otp_requests" ("id", "user_id", "phone", "purpose", "provider", "status", "expires_at", "created_at")
          VALUES (${randomUUID()}::uuid, ${secondUser}::uuid, '+919876543212',
            'PHONE_VERIFICATION', 'WHATSAPP', 'FAILED', statement_timestamp(),
            statement_timestamp() - INTERVAL '2 hours')
        `;
            await tx.$executeRaw`
          INSERT INTO "otp_requests" ("id", "user_id", "phone", "purpose", "provider", "status", "expires_at", "created_at")
          VALUES (${randomUUID()}::uuid, ${fourthUser}::uuid, ${`+9190000000${attempt}1`},
            'PHONE_VERIFICATION', 'WHATSAPP', 'FAILED', statement_timestamp(),
            statement_timestamp() - INTERVAL '2 minutes')
        `;
          }
          await expect(
            repository.createRequest(thirdUser, randomUUID(), "+919876543212", "444444", key),
          ).rejects.toMatchObject({ status: 429 });
          await expect(
            repository.createRequest(fourthUser, randomUUID(), "+919876543213", "444444", key),
          ).rejects.toMatchObject({ status: 429 });
          throw rollback;
        },
        { timeout: 30_000 },
      );
      throw new Error("Test transaction unexpectedly committed");
    } catch (error) {
      if (error !== rollback) throw error;
    } finally {
      await client.$disconnect();
    }
  },
  40_000,
);
