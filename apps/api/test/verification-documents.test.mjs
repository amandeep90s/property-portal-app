import "reflect-metadata";
import { jest } from "@jest/globals";
import {
  GetPublicAccessBlockCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import {
  BadRequestException,
  ForbiddenException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  verificationDocumentAccessResponseSchema,
  verificationDocumentUploadResponseSchema,
  verificationDraftResponseSchema,
  verificationSubmissionResponseSchema,
} from "@repo/contracts";
import cookieParser from "cookie-parser";
import request from "supertest";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import {
  MAX_DOCUMENT_BYTES,
  VerificationDocumentsService,
} from "@/verifications/verification-documents.service.js";
import { VerificationDocumentStorageService } from "@/verifications/verification-document-storage.service.js";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");
const { VerificationDocumentsController } =
  await import("@/verifications/verification-documents.controller.js");
const { AdminVerificationDocumentsController } =
  await import("@/admin/admin-verification-documents.controller.js");
const userId = "018f0000-0000-7000-8000-000000000001";
const verificationId = "018f0000-0000-7000-8000-000000000002";
const documentId = "018f0000-0000-7000-8000-000000000003";
const sessionId = "018f0000-0000-7000-8000-000000000004";

test("document storage is disabled by default and outside development or test", () => {
  for (const values of [
    {},
    {
      VERIFICATION_DOCUMENTS_ENABLED: "true",
      OBJECT_STORAGE_BUCKET: "test-bucket",
      OBJECT_STORAGE_REGION: "auto",
      OBJECT_STORAGE_ENDPOINT: "https://account123.r2.cloudflarestorage.com",
      OBJECT_STORAGE_ACCESS_KEY_ID: "test-access-key",
      OBJECT_STORAGE_SECRET_ACCESS_KEY: "test-secret-key",
      NODE_ENV: "production",
    },
  ]) {
    const storage = new VerificationDocumentStorageService({ get: (name) => values[name] });
    expect(() => storage.assertConfigured()).toThrow(ServiceUnavailableException);
  }
});

test("stores private synthetic objects with encryption and attachment headers", async () => {
  const send = jest
    .spyOn(S3Client.prototype, "send")
    .mockResolvedValueOnce({
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        IgnorePublicAcls: true,
        BlockPublicPolicy: true,
        RestrictPublicBuckets: true,
      },
    })
    .mockResolvedValueOnce({});
  try {
    const values = {
      VERIFICATION_DOCUMENTS_ENABLED: "true",
      OBJECT_STORAGE_BUCKET: "test-bucket",
      OBJECT_STORAGE_REGION: "auto",
      OBJECT_STORAGE_ENDPOINT: "https://account123.r2.cloudflarestorage.com",
      OBJECT_STORAGE_ACCESS_KEY_ID: "test-access-key",
      OBJECT_STORAGE_SECRET_ACCESS_KEY: "test-secret-key",
      NODE_ENV: "test",
    };
    const storage = new VerificationDocumentStorageService({ get: (name) => values[name] });
    const bytes = Buffer.from("%PDF-synthetic");
    await storage.put("verification-documents/example", bytes, "application/pdf");
    expect(send.mock.calls[0][0]).toBeInstanceOf(GetPublicAccessBlockCommand);
    const command = send.mock.calls[1][0];
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input).toMatchObject({
      Bucket: "test-bucket",
      Key: "verification-documents/example",
      Body: bytes,
      ContentType: "application/pdf",
      ContentDisposition: "attachment",
      CacheControl: "no-store",
      ServerSideEncryption: "AES256",
    });
    expect(command.input.ACL).toBeUndefined();
  } finally {
    send.mockRestore();
  }
});

test("refuses storage when bucket public-access blocking cannot be verified", async () => {
  const send = jest.spyOn(S3Client.prototype, "send").mockResolvedValue({
    PublicAccessBlockConfiguration: { BlockPublicAcls: true },
  });
  try {
    const values = {
      VERIFICATION_DOCUMENTS_ENABLED: "true",
      OBJECT_STORAGE_BUCKET: "test-bucket",
      OBJECT_STORAGE_REGION: "auto",
      OBJECT_STORAGE_ENDPOINT: "https://account123.r2.cloudflarestorage.com",
      OBJECT_STORAGE_ACCESS_KEY_ID: "test-access-key",
      OBJECT_STORAGE_SECRET_ACCESS_KEY: "test-secret-key",
      NODE_ENV: "test",
    };
    const storage = new VerificationDocumentStorageService({ get: (name) => values[name] });
    await expect(
      storage.put("example", Buffer.from("data"), "application/pdf"),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(send).toHaveBeenCalledTimes(1);
  } finally {
    send.mockRestore();
  }
});

test("requires the current encrypted object to exist before submission", async () => {
  const privateBucket = {
    PublicAccessBlockConfiguration: {
      BlockPublicAcls: true,
      IgnorePublicAcls: true,
      BlockPublicPolicy: true,
      RestrictPublicBuckets: true,
    },
  };
  const send = jest
    .spyOn(S3Client.prototype, "send")
    .mockResolvedValueOnce(privateBucket)
    .mockResolvedValueOnce({ ContentLength: 16, ServerSideEncryption: "AES256" })
    .mockResolvedValueOnce(privateBucket)
    .mockResolvedValueOnce({ ContentLength: 15, ServerSideEncryption: "AES256" });
  try {
    const values = {
      VERIFICATION_DOCUMENTS_ENABLED: "true",
      OBJECT_STORAGE_BUCKET: "test-bucket",
      OBJECT_STORAGE_REGION: "auto",
      OBJECT_STORAGE_ENDPOINT: "https://account123.r2.cloudflarestorage.com",
      OBJECT_STORAGE_ACCESS_KEY_ID: "test-access-key",
      OBJECT_STORAGE_SECRET_ACCESS_KEY: "test-secret-key",
      NODE_ENV: "test",
    };
    const storage = new VerificationDocumentStorageService({ get: (name) => values[name] });
    await storage.assertAvailable("verification-documents/example", 16);
    expect(send.mock.calls[1][0]).toBeInstanceOf(HeadObjectCommand);
    await expect(
      storage.assertAvailable("verification-documents/example", 16),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  } finally {
    send.mockRestore();
  }
});

test("validates file signatures and never stores the supplied filename", async () => {
  const repository = {
    addDocument: jest.fn(async (_user, _verification, _document, save) => save()),
  };
  const storage = {
    assertConfigured: jest.fn(),
    put: jest.fn().mockResolvedValue(undefined),
    remove: jest.fn(),
  };
  const service = new VerificationDocumentsService(repository, storage);
  const bytes = Buffer.from("%PDF-synthetic");
  await expect(
    service.upload(
      userId,
      verificationId,
      { documentType: "PAN" },
      {
        buffer: bytes,
        size: bytes.length,
        mimetype: "image/png",
      },
    ),
  ).rejects.toBeInstanceOf(BadRequestException);
  const oversized = Buffer.alloc(MAX_DOCUMENT_BYTES + 1);
  await expect(
    service.upload(
      userId,
      verificationId,
      { documentType: "PAN" },
      {
        buffer: oversized,
        size: oversized.length,
        mimetype: "application/pdf",
      },
    ),
  ).rejects.toBeInstanceOf(BadRequestException);
  expect(repository.addDocument).not.toHaveBeenCalled();
  const result = await service.upload(
    userId,
    verificationId,
    { documentType: "PAN" },
    {
      buffer: bytes,
      size: bytes.length,
      mimetype: "application/pdf",
      originalname: "private-name.pdf",
    },
  );
  expect(verificationDocumentUploadResponseSchema.safeParse(result).success).toBe(true);
  const metadata = repository.addDocument.mock.calls[0][2];
  expect(metadata.filename).toBe("document.pdf");
  expect(metadata.key).not.toContain(userId);
  expect(storage.put).toHaveBeenCalledWith(metadata.key, bytes, "application/pdf");
});

test("review requires an admin session before asking the repository for a document", async () => {
  const repository = { authorizeReview: jest.fn() };
  const service = new VerificationDocumentsService(repository, { assertConfigured: jest.fn() });
  await expect(service.reviewUrl({ userId }, verificationId, documentId)).rejects.toBeInstanceOf(
    ForbiddenException,
  );
  expect(repository.authorizeReview).not.toHaveBeenCalled();
});

test("does not sign a review URL if authorization fails", async () => {
  const repository = { authorizeReview: jest.fn().mockRejectedValue(new Error("not authorized")) };
  const storage = { assertConfigured: jest.fn(), createReviewUrl: jest.fn() };
  const service = new VerificationDocumentsService(repository, storage);
  await expect(
    service.reviewUrl({ userId, adminSessionId: sessionId }, verificationId, documentId),
  ).rejects.toThrow("not authorized");
  expect(storage.createReviewUrl).not.toHaveBeenCalled();
});

test("submission remains behind the synthetic storage gate", async () => {
  const repository = { submit: jest.fn() };
  const storage = {
    assertConfigured: jest.fn(() => {
      throw new ServiceUnavailableException();
    }),
  };
  const service = new VerificationDocumentsService(repository, storage);
  await expect(service.submit(userId, verificationId)).rejects.toBeInstanceOf(
    ServiceUnavailableException,
  );
  expect(repository.submit).not.toHaveBeenCalled();
});

test("submission checks the current object before returning pending status", async () => {
  const repository = {
    submit: jest.fn(async (_user, id, checkDocument) => {
      await checkDocument("verification-documents/current", 16);
      return { id, submittedAt: new Date("2030-01-01T00:00:00.000Z") };
    }),
  };
  const storage = {
    assertConfigured: jest.fn(),
    assertAvailable: jest.fn().mockResolvedValue(undefined),
  };
  const service = new VerificationDocumentsService(repository, storage);
  const response = await service.submit(userId, verificationId);
  expect(storage.assertAvailable).toHaveBeenCalledWith("verification-documents/current", 16);
  expect(verificationSubmissionResponseSchema.safeParse(response).success).toBe(true);
});

describe("document HTTP routes", () => {
  let app;
  let service;

  beforeEach(async () => {
    service = {
      createDraft: jest
        .fn()
        .mockResolvedValue({
          id: verificationId,
          verificationType: "IDENTITY",
          status: "NOT_SUBMITTED",
        }),
      upload: jest.fn().mockResolvedValue({ id: documentId }),
      submit: jest.fn().mockResolvedValue({
        id: verificationId,
        status: "PENDING",
        submittedAt: "2030-01-01T00:00:00.000Z",
      }),
      listForReview: jest.fn().mockResolvedValue({ items: [] }),
      reviewUrl: jest
        .fn()
        .mockResolvedValue({ url: "https://example.test/signed", expiresInSeconds: 60 }),
    };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
      controllers: [VerificationDocumentsController, AdminVerificationDocumentsController],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        {
          provide: AuthService,
          useValue: {
            verifyAccessToken: jest.fn().mockResolvedValue({ userId, adminSessionId: sessionId }),
          },
        },
        { provide: VerificationDocumentsService, useValue: service },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test("requires authentication and validates draft types", async () => {
    await request(app.getHttpServer())
      .post("/verifications/drafts")
      .send({ verificationType: "IDENTITY" })
      .expect(401);
    await request(app.getHttpServer())
      .post("/verifications/drafts")
      .set("Cookie", "property_access=valid")
      .send({ verificationType: "OTHER" })
      .expect(400);
    const response = await request(app.getHttpServer())
      .post("/verifications/drafts")
      .set("Cookie", "property_access=valid")
      .send({ verificationType: "IDENTITY" })
      .expect("Cache-Control", "no-store")
      .expect(201);
    expect(verificationDraftResponseSchema.safeParse(response.body).success).toBe(true);
    expect(service.createDraft).toHaveBeenCalledWith(userId, { verificationType: "IDENTITY" });
  });

  test("accepts only configured document types and forwards the authenticated principal", async () => {
    await request(app.getHttpServer())
      .post(`/verifications/${verificationId}/documents`)
      .set("Cookie", "property_access=valid")
      .field("documentType", "OTHER")
      .attach("file", Buffer.from("%PDF-synthetic"), "test.pdf")
      .expect(400);
    const response = await request(app.getHttpServer())
      .post(`/verifications/${verificationId}/documents`)
      .set("Cookie", "property_access=valid")
      .set("X-User-Id", "another-user")
      .field("documentType", "PAN")
      .attach("file", Buffer.from("%PDF-synthetic"), {
        filename: "test.pdf",
        contentType: "application/pdf",
      })
      .expect(201);
    expect(verificationDocumentUploadResponseSchema.safeParse(response.body).success).toBe(true);
    expect(service.upload).toHaveBeenCalledWith(
      userId,
      verificationId,
      { documentType: "PAN" },
      expect.objectContaining({ mimetype: "application/pdf" }),
    );
  });

  test("accepts the exact file limit and rejects an additional byte", async () => {
    await request(app.getHttpServer())
      .post(`/verifications/${verificationId}/documents`)
      .set("Cookie", "property_access=valid")
      .field("documentType", "PAN")
      .attach("file", Buffer.alloc(MAX_DOCUMENT_BYTES), "test.pdf")
      .expect(201);
    await request(app.getHttpServer())
      .post(`/verifications/${verificationId}/documents`)
      .set("Cookie", "property_access=valid")
      .field("documentType", "PAN")
      .attach("file", Buffer.alloc(MAX_DOCUMENT_BYTES + 1), "test.pdf")
      .expect(413);
    expect(service.upload).toHaveBeenCalledTimes(1);
  });

  test("requires authentication and a valid draft ID when submitting", async () => {
    await request(app.getHttpServer()).post(`/verifications/${verificationId}/submit`).expect(401);
    await request(app.getHttpServer())
      .post("/verifications/not-a-uuid/submit")
      .set("Cookie", "property_access=valid")
      .expect(400);
    const response = await request(app.getHttpServer())
      .post(`/verifications/${verificationId}/submit`)
      .set("Cookie", "property_access=valid")
      .set("X-User-Id", "another-user")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(verificationSubmissionResponseSchema.safeParse(response.body).success).toBe(true);
    expect(service.submit).toHaveBeenCalledWith(userId, verificationId);
  });

  test("review URLs are not cacheable and are tied to both validated identifiers", async () => {
    const response = await request(app.getHttpServer())
      .post(`/admin/verifications/${verificationId}/documents/${documentId}/access`)
      .set("Cookie", "property_access=valid")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(verificationDocumentAccessResponseSchema.safeParse(response.body).success).toBe(true);
    expect(service.reviewUrl).toHaveBeenCalledWith(
      { userId, adminSessionId: sessionId },
      verificationId,
      documentId,
    );
  });
});
