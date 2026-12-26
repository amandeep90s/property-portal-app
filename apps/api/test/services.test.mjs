import {
  adminServiceDecisionSchema,
  serviceCreateSchema,
  serviceEnquiryCreateSchema,
  serviceListQuerySchema,
  serviceUpdateSchema,
} from "@repo/contracts";

const categoryId = "018f0000-0000-7000-8000-000000000001";
const localityId = "018f0000-0000-7000-8000-000000000002";
const serviceInput = {
  categoryId,
  title: "Synthetic plumbing service",
  description: "Synthetic service details for contract validation.",
  priceType: "STARTING_AT",
  startingPrice: 1250,
  serviceArea: { localityIds: [localityId] },
};

test("validates service drafts, service areas, and price rules", () => {
  expect(serviceCreateSchema.safeParse(serviceInput).success).toBe(true);
  expect(serviceCreateSchema.safeParse({ ...serviceInput, priceType: "QUOTE", startingPrice: 100 }).success).toBe(
    false,
  );
  expect(
    serviceCreateSchema.safeParse({
      ...serviceInput,
      serviceArea: { localityIds: [localityId, localityId] },
    }).success,
  ).toBe(false);
  expect(serviceCreateSchema.safeParse({ ...serviceInput, status: "PUBLISHED" }).success).toBe(false);
  expect(serviceUpdateSchema.safeParse({}).success).toBe(false);
  expect(serviceUpdateSchema.safeParse({ priceType: "QUOTE" }).success).toBe(true);
});

test("applies safe discovery pagination and requires reasons for moderation rejection", () => {
  expect(serviceListQuerySchema.parse({})).toMatchObject({
    page: 1,
    pageSize: 20,
  });
  expect(serviceListQuerySchema.safeParse({ page: "0" }).success).toBe(false);
  expect(adminServiceDecisionSchema.safeParse({ status: "PUBLISHED" }).success).toBe(true);
  expect(adminServiceDecisionSchema.safeParse({ status: "REJECTED" }).success).toBe(false);
  expect(
    adminServiceDecisionSchema.safeParse({
      status: "REJECTED",
      reason: "Please clarify the service description.",
    }).success,
  ).toBe(true);
});

test("requires explicit consent and a versioned notice for service enquiries", () => {
  const valid = {
    consent: true,
    consentNoticeVersion: "service-enquiry-v1",
    message: "Please contact me about availability.",
  };
  expect(serviceEnquiryCreateSchema.safeParse(valid).success).toBe(true);
  expect(serviceEnquiryCreateSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
  expect(serviceEnquiryCreateSchema.safeParse({ ...valid, consentNoticeVersion: " " }).success).toBe(false);
  expect(serviceEnquiryCreateSchema.safeParse({ ...valid, unknown: true }).success).toBe(false);
});
