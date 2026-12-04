import "reflect-metadata";
import { jest } from "@jest/globals";
import { ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  phoneVerificationRequestResponseSchema,
  phoneVerificationRequestSchema,
} from "@repo/contracts";
import cookieParser from "cookie-parser";
import request from "supertest";
import { AccessTokenGuard } from "@/modules/auth/guards/access-token.guard.js";
import { AuthService } from "@/modules/auth/services/auth.service.js";
import { phoneOtpHash, phoneOtpKey, phoneOtpMatches } from "@/modules/auth/phone-otp.js";
import { PhoneVerificationService } from "@/modules/auth/services/phone-verification.service.js";
import { WhatsappCloudService } from "@/modules/auth/providers/whatsapp-cloud.service.js";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");
const { PhoneVerificationController } = await import("@/modules/auth/phone-verification.controller.js");

const userId = "018f0000-0000-7000-8000-000000000001";
const requestId = "018f0000-0000-7000-8000-000000000002";
const input = { phone: "+919876543210", whatsappOptIn: true };
const keyHex = "ab".repeat(32);

test("phone OTP hashes are keyed and bound to the request, user and phone", () => {
  const key = phoneOtpKey(keyHex);
  const hash = phoneOtpHash(key, requestId, userId, input.phone, "123456");
  expect(phoneOtpMatches(hash, phoneOtpHash(key, requestId, userId, input.phone, "123456"))).toBe(
    true,
  );
  expect(phoneOtpMatches(hash, phoneOtpHash(key, requestId, userId, input.phone, "123457"))).toBe(
    false,
  );
  expect(
    phoneOtpMatches(hash, phoneOtpHash(key, requestId, userId, "+919876543211", "123456")),
  ).toBe(false);
  expect(
    phoneOtpMatches(hash, phoneOtpHash(key, requestId, "another-user", input.phone, "123456")),
  ).toBe(false);
  expect(() => phoneOtpKey("weak")).toThrow(ServiceUnavailableException);
});

test("requests a code without returning it and invalidates it on delivery failure", async () => {
  const repository = {
    createRequest: jest.fn().mockResolvedValue({ expiresAt: new Date("2030-01-01T00:00:00Z") }),
    failRequest: jest.fn().mockResolvedValue(undefined),
    verifyRequest: jest.fn().mockResolvedValue("invalid"),
  };
  const whatsapp = {
    assertConfigured: jest.fn(),
    sendVerificationCode: jest.fn().mockResolvedValue(undefined),
  };
  const service = new PhoneVerificationService(repository, whatsapp, { get: () => keyHex });
  const result = await service.requestCode(userId, input);
  expect(phoneVerificationRequestResponseSchema.safeParse(result).success).toBe(true);
  const [storedUser, id, phone, code] = repository.createRequest.mock.calls[0];
  expect(storedUser).toBe(userId);
  expect(phone).toBe(input.phone);
  expect(code).toMatch(/^\d{6}$/);
  expect(result).toEqual({ requestId: id, expiresAt: "2030-01-01T00:00:00.000Z" });
  expect(whatsapp.sendVerificationCode).toHaveBeenCalledWith(input.phone, code);
  const failure = new ServiceUnavailableException();
  whatsapp.sendVerificationCode.mockRejectedValueOnce(failure);
  await expect(service.requestCode(userId, input)).rejects.toBe(failure);
  expect(repository.failRequest).toHaveBeenCalledWith(
    userId,
    repository.createRequest.mock.calls[1][1],
  );
  await expect(service.verifyCode(userId, requestId, "123456")).rejects.toBeInstanceOf(
    UnauthorizedException,
  );
});

test("constructs an authentication template request without making a network call", async () => {
  const values = {
    WHATSAPP_ACCESS_TOKEN: "test-token",
    WHATSAPP_PHONE_NUMBER_ID: "12345",
    WHATSAPP_GRAPH_API_VERSION: "v26.0",
    WHATSAPP_AUTH_TEMPLATE_NAME: "phone_code",
    WHATSAPP_AUTH_TEMPLATE_LANGUAGE: "en_US",
  };
  const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue({
    ok: true,
    json: async () => ({ messages: [{ id: "test-message" }] }),
  });
  try {
    const whatsapp = new WhatsappCloudService({ get: (name) => values[name] });
    await whatsapp.sendVerificationCode(input.phone, "123456");
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://graph.facebook.com/v26.0/12345/messages");
    expect(options.redirect).toBe("error");
    const body = JSON.parse(options.body);
    expect(body.to).toBe("919876543210");
    expect(body.template.name).toBe("phone_code");
    expect(body.template.components).toEqual([
      { type: "body", parameters: [{ type: "text", text: "123456" }] },
      {
        type: "button",
        sub_type: "url",
        index: "0",
        parameters: [{ type: "text", text: "123456" }],
      },
    ]);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    await expect(whatsapp.sendVerificationCode(input.phone, "123456")).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400 });
    await expect(whatsapp.sendVerificationCode(input.phone, "123456")).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  } finally {
    fetchMock.mockRestore();
  }
});

describe("phone verification HTTP boundary", () => {
  let app;
  let verification;

  beforeEach(async () => {
    verification = {
      requestCode: jest.fn().mockResolvedValue({
        requestId,
        expiresAt: "2030-01-01T00:00:00.000Z",
      }),
      verifyCode: jest.fn().mockResolvedValue({ message: "Phone number verified" }),
    };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
      controllers: [PhoneVerificationController],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        {
          provide: AuthService,
          useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId }) },
        },
        { provide: PhoneVerificationService, useValue: verification },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  test("requires authentication, E.164 numbers and explicit opt-in", async () => {
    await request(app.getHttpServer()).post("/auth/otp/request").send(input).expect(401);
    await request(app.getHttpServer())
      .post("/auth/otp/request")
      .set("Cookie", "property_access=valid")
      .send({ phone: "9876543210", whatsappOptIn: true })
      .expect(400);
    await request(app.getHttpServer())
      .post("/auth/otp/request")
      .set("Cookie", "property_access=valid")
      .send({ phone: input.phone, whatsappOptIn: false })
      .expect(400);
    expect(verification.requestCode).not.toHaveBeenCalled();
  });

  test("uses the authenticated user for an opted-in request", async () => {
    const response = await request(app.getHttpServer())
      .post("/auth/otp/request")
      .set("Cookie", "property_access=valid")
      .set("X-User-Id", "another-user")
      .send(input)
      .expect("Cache-Control", "no-store")
      .expect(202);
    expect(phoneVerificationRequestResponseSchema.safeParse(response.body).success).toBe(true);
    expect(verification.requestCode).toHaveBeenCalledWith(userId, input);
    expect(phoneVerificationRequestSchema.safeParse(input).success).toBe(true);
  });

  test("validates the request identifier and six-digit code", async () => {
    await request(app.getHttpServer())
      .post("/auth/otp/verify")
      .set("Cookie", "property_access=valid")
      .send({ requestId, code: "12345" })
      .expect(400);
    await request(app.getHttpServer())
      .post("/auth/otp/verify")
      .set("Cookie", "property_access=valid")
      .send({ requestId, code: "123456" })
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(verification.verifyCode).toHaveBeenCalledWith(userId, requestId, "123456");
  });
});
