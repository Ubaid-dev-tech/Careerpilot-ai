import { z } from 'zod';

export const AnalyzeCvRequestSchema = z.object({
  resumeId: z.string().uuid().optional(),
  fileHash: z.string().max(128).optional(),
  targetSector: z.string().trim().max(120).optional().default(''),
  targetRole: z.string().trim().max(120).optional().default(''),
  rawText: z.string().min(30).max(100000).optional(),
  structured: z.record(z.string(), z.unknown()).optional(),
});

export const SaveReportRequestSchema = z.object({
  cv_filename: z.string().trim().min(1).max(255).optional().default('Uploaded_CV'),
  ats_score: z.number().min(0).max(100).optional().default(0),
  analysis_json: z.record(z.string(), z.unknown()).optional().default({}),
});

export const RegisterRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (at least 2 characters).')
    .max(120),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters long.')
    .max(128),
});

export const FeedbackRequestSchema = z.object({
  cv_filename: z.string().trim().max(255).optional().default('Uploaded_CV'),
  ats_score: z.number().min(0).max(100),
  was_correct: z.boolean(),
  comment: z.string().trim().max(500).optional().default(''),
});

export const UpdateProfileRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(120),
  preferred_language: z.enum(['en', 'ur']).default('en'),
  target_sector: z.string().trim().max(120).optional().default(''),
});
