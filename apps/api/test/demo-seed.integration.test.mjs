import "reflect-metadata";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { JwtService } from "@nestjs/jwt";
import { createPrismaClient } from "@repo/db";
import { AuthService } from "@/auth/auth.service.js";
import { PrismaAuthRepository } from "@/auth/repositories/prisma-auth.repository.js";
import { PrismaServicesRepository } from "@/services/repositories/prisma-services.repository.js";

// This test seeds and modifies the explicitly provided disposable database.
const databaseUrl = process.env.DEMO_SEED_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "seeds login scenarios and resets credentials and sessions on rerun",
  async () => {
    const dbRoot = fileURLToPath(new URL("../../../packages/db/", import.meta.url));
    const password = randomBytes(24).toString("base64url");
    const nextPassword = randomBytes(24).toString("base64url");
    const seed = (value, count) =>
      execFileSync(process.execPath, ["scripts/seed-local.mjs"], {
        cwd: dbRoot,
        env: {
          ...process.env,
          NODE_ENV: "test",
          DATABASE_URL: databaseUrl,
          DEMO_ACCOUNT_PASSWORD: value,
          DEMO_LISTING_COUNT: String(count),
        },
        stdio: "pipe",
      });
    const client = createPrismaClient(databaseUrl);
    const auth = new AuthService(
      new PrismaAuthRepository({ client }),
      new JwtService(),
      { get: () => randomSecret },
      {},
    );
    const randomSecret = randomBytes(32).toString("base64url");
    const customCategorySlug = `custom-${randomUUID()}`;

    try {
      seed(password, 24);
      const services = new PrismaServicesRepository({ client });
      const categories = await services.listCategories();
      const plumber = categories.find((category) => category.slug === "plumber");
      expect(plumber).toMatchObject({ name: "Plumber" });
      expect(categories.map((category) => category.slug)).toEqual(
        expect.arrayContaining([
          "architect",
          "carpenter",
          "electrician",
          "home-cleaning",
          "interior-designer",
          "mason",
          "painter",
          "pest-control",
          "plumber",
          "property-surveyor",
          "ac-installation-repair",
          "construction-contractor",
          "flooring-tiling",
          "household-help",
          "movers-packers",
          "solar-installation-repair",
          "waterproofing",
        ]),
      );
      await client.serviceCategory.update({
        where: { id: plumber.id },
        data: { name: "Changed name", isActive: false },
      });
      const customCategory = await client.serviceCategory.create({
        data: { name: "Custom category", slug: customCategorySlug },
      });
      const accounts = [
        ["demo-owner@example.test", ["OWNER"], ["IDENTITY"], true],
        ["demo-dealer@example.test", ["DEALER"], ["DEALER_BUSINESS", "IDENTITY"], true],
        ["demo-unverified-owner@example.test", ["OWNER"], [], false],
        ["demo-customer@example.test", [], [], false],
        ["demo-provider@example.test", ["SERVICE_PROVIDER"], ["IDENTITY"], true],
        ["demo-unverified-provider@example.test", ["SERVICE_PROVIDER"], [], false],
      ];
      expect(
        await client.service.count({
          where: {
            provider: { email: "demo-provider@example.test" },
            status: "PUBLISHED",
            deletedAt: null,
          },
        }),
      ).toBe(8);
      let ownerSession;
      for (const [email, roles, verificationTypes, phoneVerified] of accounts) {
        const session = await auth.login(email, password);
        expect(session.user.roles).toEqual(roles);
        const user = await client.user.findUniqueOrThrow({
          where: { email },
          include: { verifications: true },
        });
        expect(Boolean(user.phoneVerifiedAt)).toBe(phoneVerified);
        expect(
          user.verifications
            .filter((v) => v.status === "VERIFIED")
            .map((v) => v.verificationType)
            .sort(),
        ).toEqual(verificationTypes);
        if (email === "demo-owner@example.test") ownerSession = session;
      }
      await expect(auth.login("demo-owner@example.test", nextPassword)).rejects.toThrow();

      seed(nextPassword, 1);
      expect((await services.listCategories()).find((category) => category.slug === "plumber")).toMatchObject({
        id: plumber.id,
        name: "Plumber",
      });
      expect(await client.serviceCategory.findUnique({ where: { id: customCategory.id } })).toMatchObject({
        slug: customCategorySlug,
        isActive: true,
      });
      await expect(auth.login("demo-owner@example.test", password)).rejects.toThrow();
      await expect(auth.refresh(ownerSession.refreshToken)).rejects.toThrow();
      await expect(auth.verifyAccessToken(ownerSession.accessToken)).rejects.toThrow();
      await expect(auth.login("demo-owner@example.test", nextPassword)).resolves.toBeDefined();
      expect(await client.listing.count({ where: { slug: "demo-listing-000024" } })).toBe(1);
      expect(
        await client.service.count({
          where: {
            provider: { email: "demo-provider@example.test" },
            status: "PUBLISHED",
            deletedAt: null,
          },
        }),
      ).toBe(8);
      expect(
        await client.userRole.count({
          where: { user: { email: "demo-seller-008@example.test" }, role: "DEALER" },
        }),
      ).toBe(1);
    } finally {
      try {
        await client.serviceCategory.deleteMany({ where: { slug: customCategorySlug } });
      } finally {
        await client.$disconnect();
      }
    }
  },
  120_000,
);
