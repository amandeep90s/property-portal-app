import "reflect-metadata";
import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { OptionalAccessTokenGuard } from "@/auth/optional-access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { ListingEnquiriesController } from "@/listings/listing-enquiries.controller.js";
import { ListingEnquiriesService } from "@/listings/listing-enquiries.service.js";
import { ApplicationError } from "@/common/errors/application-error.js";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");
const customerId = "018f0000-0000-7000-8000-000000000001";
const enquiryId = "018f0000-0000-7000-8000-000000000002";
const validInput = {
  customerName: "A Customer",
  customerPhone: "+919876543210",
  consent: true,
  consentNoticeVersion: "contact-v1",
};

test("preserves typed repository enquiry failures and unexpected failures", async () => {
  const repository = {
    create: jest.fn().mockRejectedValue(
      new ApplicationError("FORBIDDEN", "You cannot enquire about your own listing"),
    ),
  };
  const service = new ListingEnquiriesService(repository);

  await expect(service.create("test-listing", validInput)).rejects.toMatchObject({ code: "FORBIDDEN" });

  repository.create.mockRejectedValueOnce(new ApplicationError("NOT_FOUND", "Listing not found"));
  await expect(service.create("test-listing", validInput)).rejects.toMatchObject({ code: "NOT_FOUND" });

  const unexpected = new Error("database unavailable");
  repository.create.mockRejectedValueOnce(unexpected);
  await expect(service.create("test-listing", validInput)).rejects.toBe(unexpected);
});

describe("listing enquiry HTTP boundaries", () => {
  let app;
  let enquiries;

  beforeEach(async () => {
    enquiries = {
      create: jest.fn().mockResolvedValue({
        id: enquiryId,
        contactRevealedAt: "2026-12-07T00:00:00.000Z",
        seller: {
          name: "A Seller",
          phone: "+919876543211",
          whatsappUrl: "https://wa.me/919876543211",
        },
      }),
      listForSeller: jest.fn().mockResolvedValue({
        items: [],
        page: 1,
        pageSize: 20,
        hasMore: false,
      }),
      updateStatus: jest.fn().mockResolvedValue({
        id: enquiryId,
        status: "CONTACTED",
        updatedAt: "2026-12-07T00:00:00.000Z",
      }),
    };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
      controllers: [ListingEnquiriesController],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        OptionalAccessTokenGuard,
        {
          provide: AuthService,
          useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId: customerId }) },
        },
        { provide: ListingEnquiriesService, useValue: enquiries },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test("submits a consented enquiry for guests and associates authenticated customers", async () => {
    await request(app.getHttpServer())
      .post("/listings/test-listing/enquiries")
      .send(validInput)
      .expect("Cache-Control", "no-store")
      .expect(201);
    expect(enquiries.create).toHaveBeenLastCalledWith(
      "test-listing",
      { ...validInput, marketingOptIn: false },
      undefined,
    );

    await request(app.getHttpServer())
      .post("/listings/test-listing/enquiries")
      .set("Cookie", "property_access=valid")
      .send(validInput)
      .expect(201);
    expect(enquiries.create).toHaveBeenLastCalledWith(
      "test-listing",
      { ...validInput, marketingOptIn: false },
      customerId,
    );
  });

  test("rejects invalid consent and malformed contact data before creating an enquiry", async () => {
    await request(app.getHttpServer())
      .post("/listings/test-listing/enquiries")
      .send({ ...validInput, consent: false })
      .expect(400);
    await request(app.getHttpServer())
      .post("/listings/test-listing/enquiries")
      .send({ ...validInput, customerPhone: "9876543210" })
      .expect(400);
    expect(enquiries.create).not.toHaveBeenCalled();
  });

  test("requires seller authentication and validates enquiry status changes", async () => {
    await request(app.getHttpServer()).get("/seller/enquiries").expect(401);
    await request(app.getHttpServer())
      .get("/seller/enquiries")
      .set("Cookie", "property_access=valid")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(enquiries.listForSeller).toHaveBeenCalledWith(customerId, {
      page: 1,
      pageSize: 20,
    });

    await request(app.getHttpServer())
      .patch(`/seller/enquiries/${enquiryId}/status`)
      .set("Cookie", "property_access=valid")
      .send({ status: "CONTACTED" })
      .expect(200);
    expect(enquiries.updateStatus).toHaveBeenCalledWith(customerId, enquiryId, {
      status: "CONTACTED",
    });

    await request(app.getHttpServer())
      .patch(`/seller/enquiries/${enquiryId}/status`)
      .set("Cookie", "property_access=valid")
      .send({ status: "NEW" })
      .expect(400);
  });
});
