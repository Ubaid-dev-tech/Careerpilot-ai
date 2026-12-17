import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildComprehensiveAnalysisPrompt,
  buildStructuredCvPrompt,
} from '../src/lib/prompts.ts';

describe('Prompt Builders (src/lib/prompts.ts)', () => {
  it('builds structured CV prompt with grounding rules and attachment note', () => {
    const prompt = buildStructuredCvPrompt('Sample CV text for testing', true);
    assert.ok(prompt.includes('STRICT GROUNDING RULES'));
    assert.ok(prompt.includes('A CV file (PDF or photo) is attached directly'));
    assert.ok(prompt.includes('Sample CV text for testing'));
  });

  it('builds comprehensive analysis prompt with 100-point rubric and fresh-grad seniority rule', () => {
    const prompt = buildComprehensiveAnalysisPrompt({
      rawText: 'BS Computer Science fresh graduate',
      structured: {
        name: 'Ali',
        email: 'ali@example.com',
        phone: '',
        education: ['BS Computer Science'],
        skills: ['TypeScript', 'Next.js'],
        experience_years: 0,
        projects: [],
        certifications: [],
        summary: '',
      },
      marketKeywords: ['Next.js', 'PostgreSQL'],
      studentOrFresh: true,
      sectors: ['IT & Software', 'AI & Data'],
    });
    assert.ok(prompt.includes('TRANSPARENT 100-POINT RUBRIC'));
    assert.ok(prompt.includes('recommend ONLY Intern, Trainee, or Junior/Associate roles'));
    assert.ok(prompt.includes('Next.js, PostgreSQL'));
  });
});
