import "reflect-metadata";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { JwtService } from "@nestjs/jwt";
import { createPrismaClient } from "@repo/db";
import { AuthService } from "@/auth/auth.service.js";
import { PrismaAuthRepository } from "@/auth/repositories/prisma-auth.repository.js";
import { PrismaServicesRepository } from "@/services/repositories/prisma-services.repository.js";
import { GoodsDiscoveryRepository } from "@/goods/goods-discovery.repository.js";
import { GoodsEnquiriesRepository } from "@/goods/goods-enquiries.repository.js";

// This test seeds and modifies the explicitly provided disposable database.
const databaseUrl = process.env.DEMO_SEED_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "seeds login scenarios and resets credentials and sessions on rerun",
  async () => {
    const dbRoot = fileURLToPath(new URL("../../../packages/db/", import.meta.url));
    const password = randomBytes(24).toString("base64url");
    const nextPassword = randomBytes(24).toString("base64url");
    const runSeed = (script, extraEnvironment = {}) =>
      execFileSync(process.execPath, [`scripts/${script}`], {
        cwd: dbRoot,
        env: {
          ...process.env,
          NODE_ENV: "test",
          DATABASE_URL: databaseUrl,
          ...extraEnvironment,
        },
        stdio: "pipe",
      });
    const seedDemo = (value, count) =>
      runSeed("seed-demo.mjs", {
        DEMO_ACCOUNT_PASSWORD: value,
        DEMO_LISTING_COUNT: String(count),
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
    const editedGoodsId = "ae000000-0000-4000-8000-000000000101";
    let originalGoodsTitle;

    try {
      runSeed("seed-master.mjs");
      seedDemo(password, 24);
      const services = new PrismaServicesRepository({ client });
      const goods = new GoodsDiscoveryRepository({ client });
      const goodsEnquiries = new GoodsEnquiriesRepository({ client });
      const ownerId = "aa000000-0000-4000-8000-000000000001";
      const dealerId = "aa000000-0000-4000-8000-000000000002";
      const ownerGoodsId = "ae000000-0000-4000-8000-000000000001";
      const dealerGoodsId = "ae000000-0000-4000-8000-000000000002";
      const ownerEnquiryId = "af000000-0000-4000-8000-000000000001";
      const dealerEnquiryId = "af000000-0000-4000-8000-000000000002";
      expect((await goods.getPublic(ownerGoodsId)).offer.type).toBe("SALE");
      expect((await goods.getPublic(dealerGoodsId)).offer.type).toBe("RENT");
      const demoGoodsWhere = { sellerUserId: { in: [ownerId, dealerId] } };
      expect(await client.goodsListing.count({ where: demoGoodsWhere })).toBe(30);
      const seededGoods = await client.goodsListing.findMany({ where: demoGoodsWhere });
      const compareAsc = (a, b) => a.localeCompare(b);
      expect([...new Set(seededGoods.map((item) => item.categoryDetails.category))].sort(compareAsc)).toEqual([
        "APPLIANCES",
        "CARS",
        "ELECTRONICS",
        "FURNITURE",
        "MOTORCYCLES_SCOOTERS",
        "TOOLS",
        "TRACTORS",
      ]);
      expect(
        [...new Set(seededGoods.filter((item) => item.offer.type === "RENT").map((item) => item.offer.period))].sort(
          compareAsc,
        ),
      ).toEqual(["DAY", "MONTH", "WEEK"]);
      const search = await goods.listPublic({ page: 1, pageSize: 20, sort: "NEWEST", q: "DEMO COMPACT CAR" });
      expect(search.items).toHaveLength(4);
      expect(search.hasMore).toBe(false);
      const firstGoodsPage = await goods.listPublic({
        page: 1,
        pageSize: 20,
        sort: "NEWEST",
        q: "local search and detail-page testing",
      });
      const secondGoodsPage = await goods.listPublic({
        page: 2,
        pageSize: 20,
        sort: "NEWEST",
        q: "local search and detail-page testing",
      });
      expect(firstGoodsPage.items).toHaveLength(20);
      expect(firstGoodsPage.hasMore).toBe(true);
      expect(secondGoodsPage.items).toHaveLength(8);
      expect(secondGoodsPage.hasMore).toBe(false);
      expect(new Set([...firstGoodsPage.items, ...secondGoodsPage.items].map((item) => item.id)).size).toBe(28);
      originalGoodsTitle = seededGoods.find((item) => item.id === editedGoodsId).title;
      await client.goodsListing.update({ where: { id: editedGoodsId }, data: { title: "Seller-edited demo car" } });
      const ownerLeads = (await goodsEnquiries.listForSeller(ownerId, { page: 1, pageSize: 20 })).items;
      const dealerLeads = (await goodsEnquiries.listForSeller(dealerId, { page: 1, pageSize: 20 })).items;
      expect(ownerLeads.map((item) => item.id)).toContain(ownerEnquiryId);
      expect(ownerLeads.map((item) => item.id)).not.toContain(dealerEnquiryId);
      expect(dealerLeads.map((item) => item.id)).toContain(dealerEnquiryId);
      expect(dealerLeads.map((item) => item.id)).not.toContain(ownerEnquiryId);
      await goodsEnquiries.updateStatus(ownerId, ownerEnquiryId, { status: "CONTACTED" });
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
      ).toBe(24);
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

      seedDemo(nextPassword, 1);
      expect(await client.goodsListing.count({ where: demoGoodsWhere })).toBe(30);
      expect((await client.goodsListing.findUniqueOrThrow({ where: { id: editedGoodsId } })).title).toBe(
        "Seller-edited demo car",
      );
      expect(
        (await client.goodsEnquiry.findUniqueOrThrow({ where: { id: ownerEnquiryId } })).sellerResponseStatus,
      ).toBe("CONTACTED");
      expect(await client.goodsEnquiry.count({ where: { id: { in: [ownerEnquiryId, dealerEnquiryId] } } })).toBe(2);
      expect(await client.serviceCategory.findUniqueOrThrow({ where: { id: plumber.id } })).toMatchObject({
        name: "Changed name",
        isActive: false,
      });
      expect(await client.serviceCategory.findUnique({ where: { id: customCategory.id } })).toMatchObject({
        slug: customCategorySlug,
        isActive: true,
      });
      runSeed("seed-master.mjs");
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
      ).toBe(24);
      expect(
        await client.userRole.count({
          where: { user: { email: "demo-seller-008@example.test" }, role: "DEALER" },
        }),
      ).toBe(1);
    } finally {
      try {
        if (originalGoodsTitle) {
          await client.goodsListing.update({
            where: { id: editedGoodsId },
            data: { title: originalGoodsTitle },
          });
        }
        await client.serviceCategory.deleteMany({ where: { slug: customCategorySlug } });
      } finally {
        await client.$disconnect();
      }
    }
  },
  120_000,
);
