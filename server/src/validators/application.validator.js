import { z } from 'zod';
import mongoose from 'mongoose';
import { STATUSES } from '../models/Application.js';

const optionalUrl = z
  .string()
  .trim()
  .url('Job URL must be a valid URL')
  .refine((u) => /^https?:\/\//i.test(u), 'Job URL must start with http:// or https://')
  .or(z.literal(''));

const baseFields = {
  company: z.string().trim().min(1, 'Company is required').max(100),
  role: z.string().trim().min(1, 'Role is required').max(100),
  status: z.enum(STATUSES),
  location: z.string().trim().max(100),
  jobUrl: optionalUrl,
  salary: z.string().trim().max(50),
  appliedDate: z.coerce.date({ error: 'Invalid date' }),
  notes: z.string().trim().max(2000),
};

export const createApplicationSchema = z.object({
  ...baseFields,
  status: baseFields.status.optional(),
  location: baseFields.location.optional(),
  jobUrl: optionalUrl.optional(),
  salary: baseFields.salary.optional(),
  appliedDate: baseFields.appliedDate.optional(),
  notes: baseFields.notes.optional(),
});

// For updates every field is optional, but at least one must be supplied.
export const updateApplicationSchema = z
  .object(baseFields)
  .partial()
  .strict()
  .refine((obj) => Object.keys(obj).length > 0, 'Provide at least one field to update');

export const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(['appliedDate', '-appliedDate', 'company', '-company', 'createdAt', '-createdAt']).default('-appliedDate'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const idParamSchema = z.object({
  id: z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid application id'),
});
