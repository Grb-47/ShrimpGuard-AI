import { z } from 'zod';

const uuid = z.string().uuid();
const sensorParameter = z.enum(['ph', 'dissolved_oxygen', 'temperature', 'salinity']);
const pondStatus = z.enum(['active', 'inactive', 'archived']);
const deviceStatus = z.enum(['online', 'offline', 'maintenance', 'unknown']);
const readingQuality = z.enum(['valid', 'suspect', 'invalid']);
const riskLevel = z.enum(['low', 'moderate', 'high', 'critical']);

const limitField = (max = 100, fallback = 20) =>
  z.coerce.number().int().min(1).max(max).default(fallback);
const offsetField = z.coerce.number().int().min(0).default(0);

const paginationQuery = {
  limit: limitField(100, 20),
  offset: offsetField,
};

const optionalDateQuery = z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  z.coerce.date().optional(),
);

const optionalBooleanQuery = z.preprocess((value) => {
  if (value === 'true' || value === true) return true;
  if (value === 'false' || value === false) return false;
  return value;
}, z.boolean().optional());

const optionalText = (max) => z.string().trim().max(max).optional();
const optionalNumber = z.preprocess(
  (value) => (value === null || value === '' ? undefined : value),
  z.coerce.number().finite().nonnegative().optional(),
);
const optionalEnum = (schema) => schema.optional();

export const idParamsSchema = z.object({ id: uuid }).strict();

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(1).max(120),
    email: z.string().trim().email().max(254),
    phone: optionalText(30),
    password: z.string().min(8).max(72),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().email().max(254),
    password: z.string().min(1).max(72),
  })
  .strict();

export const farmerUpdateSchema = z
  .object({
    fullName: z.string().trim().min(1).max(120).optional(),
    phone: optionalText(30),
  })
  .strict()
  .refine((data) => data.fullName !== undefined || data.phone !== undefined, {
    message: 'At least one field must be provided',
  });

export const farmCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    locationArea: optionalText(200),
    area: optionalNumber,
    areaUnit: optionalText(30),
  })
  .strict();

export const farmUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(160).optional(),
    locationArea: optionalText(200),
    area: optionalNumber,
    areaUnit: optionalText(30),
  })
  .strict()
  .refine(
    (data) =>
      data.name !== undefined ||
      data.locationArea !== undefined ||
      data.area !== undefined ||
      data.areaUnit !== undefined,
    { message: 'At least one field must be provided' },
  );

export const farmListQuerySchema = z.object({ ...paginationQuery }).strict();

export const pondCreateSchema = z
  .object({
    farmId: uuid,
    name: z.string().trim().min(1).max(160),
    area: optionalNumber,
    areaUnit: optionalText(30),
    depth: optionalNumber,
    depthUnit: optionalText(30),
    status: optionalEnum(pondStatus),
    stockingDate: z.string().date().optional(),
  })
  .strict();

export const pondUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(160).optional(),
    area: optionalNumber,
    areaUnit: optionalText(30),
    depth: optionalNumber,
    depthUnit: optionalText(30),
    status: optionalEnum(pondStatus),
    stockingDate: z.string().date().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const pondListQuerySchema = z
  .object({
    farmId: uuid.optional(),
    ...paginationQuery,
  })
  .strict();

export const deviceCreateSchema = z
  .object({
    pondId: uuid,
    deviceSerial: z.string().trim().min(1).max(120),
    name: optionalText(120),
  })
  .strict();

export const deviceListQuerySchema = z
  .object({
    pondId: uuid.optional(),
    ...paginationQuery,
  })
  .strict();

export const sensorReadingBatchSchema = z
  .object({
    deviceId: uuid,
    qualityFlag: readingQuality.default('valid'),
    values: z
      .array(
        z
          .object({
            parameter: sensorParameter,
            value: z.coerce.number().finite(),
            recordedAt: z.coerce.date(),
          })
          .strict(),
      )
      .min(1)
      .max(4),
  })
  .strict();

export const readingHistoryQuerySchema = z
  .object({
    pondId: uuid,
    parameter: sensorParameter.optional(),
    from: optionalDateQuery,
    to: optionalDateQuery,
    limit: limitField(100, 100),
    offset: offsetField,
  })
  .strict();

export const manualReadingCreateSchema = z
  .object({
    pondId: uuid,
    parameter: z.literal('ammonia').optional().default('ammonia'),
    value: z.coerce.number().finite(),
    unit: z.string().trim().min(1).max(30),
    testKitName: optionalText(120),
    notes: optionalText(500),
    recordedAt: z.coerce.date().optional(),
  })
  .strict();

export const manualReadingListQuerySchema = z
  .object({
    pondId: uuid,
    parameter: z.string().trim().min(1).max(60).optional().default('ammonia'),
    from: optionalDateQuery,
    to: optionalDateQuery,
    ...paginationQuery,
  })
  .strict();

export const riskAnalyzeSchema = z.object({ pondId: uuid }).strict();

export const riskReportListQuerySchema = z
  .object({
    pondId: uuid,
    ...paginationQuery,
  })
  .strict();

export const riskReportParamsSchema = z.object({ reportId: uuid }).strict();

export const notificationListQuerySchema = z
  .object({
    isRead: optionalBooleanQuery,
    ...paginationQuery,
  })
  .strict();

export const notificationParamsSchema = z
  .object({ notificationId: uuid })
  .strict();

export const adminFarmsQuerySchema = z.object({ ...paginationQuery }).strict();

export const adminPondsQuerySchema = z
  .object({
    farmId: uuid.optional(),
    ...paginationQuery,
  })
  .strict();

export const adminDevicesQuerySchema = z
  .object({
    pondId: uuid.optional(),
    ...paginationQuery,
  })
  .strict();

export const adminReadingsQuerySchema = z
  .object({
    pondId: uuid,
    parameter: z
      .enum(['ph', 'dissolved_oxygen', 'temperature', 'salinity', 'ammonia'])
      .optional(),
    source: z.enum(['sensor', 'manual']).optional(),
    from: optionalDateQuery,
    to: optionalDateQuery,
    limit: limitField(200, 100),
    offset: offsetField,
  })
  .strict();

export const adminRiskReportsQuerySchema = z
  .object({
    pondId: uuid.optional(),
    riskLevel: riskLevel.optional(),
    ...paginationQuery,
  })
  .strict();

export const adminNotificationsQuerySchema = z
  .object({
    pondId: uuid.optional(),
    isRead: optionalBooleanQuery,
    ...paginationQuery,
  })
  .strict();
