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

export const JobApplicationRequestSchema = z.object({
  jobId: z.union([z.string().trim().min(1).max(128), z.number()]),
  jobTitle: z.string().trim().min(1).max(200),
  company: z.string().trim().min(1).max(200),
  fullName: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (at least 2 characters).')
    .max(120),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.'),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number.')
    .max(40),
  city: z.string().trim().max(100).optional().default(''),
  experienceYears: z.coerce.number().min(0).max(60).optional().default(0),
  expectedSalaryPkr: z.string().trim().max(80).optional().default(''),
  portfolioUrl: z.string().trim().max(500).optional().default(''),
  coverNote: z
    .string()
    .trim()
    .min(20, 'Please write a short cover note (at least 20 characters).')
    .max(3000),
  resumeId: z.union([z.string().max(128), z.number()]).nullable().optional(),
  cvFilename: z.string().trim().max(255).optional().default('Uploaded_CV'),
  matchScore: z.number().min(0).max(100).optional().default(0),
});
