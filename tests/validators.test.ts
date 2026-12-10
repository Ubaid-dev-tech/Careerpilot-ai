import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AnalyzeCvRequestSchema,
  RegisterRequestSchema,
  SaveReportRequestSchema,
} from '../src/lib/validators.ts';

describe('API Request Validators (Zod)', () => {
  it('accepts valid AnalyzeCvRequestSchema payload', () => {
    const parsed = AnalyzeCvRequestSchema.safeParse({
      rawText: 'A'.repeat(40),
      targetSector: 'IT & Software',
      targetRole: 'Full Stack Developer',
    });
    assert.equal(parsed.success, true);
  });

  it('rejects AnalyzeCvRequestSchema with too-short rawText', () => {
    const parsed = AnalyzeCvRequestSchema.safeParse({
      rawText: 'short',
    });
    assert.equal(parsed.success, false);
  });

  it('rejects RegisterRequestSchema with invalid email or short password', () => {
    const badEmail = RegisterRequestSchema.safeParse({
      name: 'Ali Raza',
      email: 'not-an-email',
      password: 'password123',
    });
    assert.equal(badEmail.success, false);

    const shortPw = RegisterRequestSchema.safeParse({
      name: 'Ali Raza',
      email: 'ali@example.com',
      password: '123',
    });
    assert.equal(shortPw.success, false);
  });

  it('applies defaults on SaveReportRequestSchema', () => {
    const parsed = SaveReportRequestSchema.safeParse({});
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.cv_filename, 'Uploaded_CV');
      assert.equal(parsed.data.ats_score, 0);
    }
  });
});
