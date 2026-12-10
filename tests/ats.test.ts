import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeATSScore,
  computeRubricScoreFromSections,
} from '../src/lib/ats.ts';

describe('ATS Rubric Score Calculation', () => {
  it('computes total strictly as sum of four section scores (30, 30, 20, 20) and derives percentages from them', () => {
    const result = computeRubricScoreFromSections({
      quantifiedImpact: { score: 15, note: 'Half of impact points' },
      roleSkillsAlignment: { score: 24, note: 'Strong alignment' },
      clarityActionVerbs: { score: 16, note: 'Clear verbs' },
      formattingCompleteness: { score: 18, note: 'Clean layout' },
    });

    assert.equal(result.overallScore, 15 + 24 + 16 + 18); // 73
    assert.equal(result.subScores.length, 4);
    assert.equal(result.subScores[0].points, 15);
    assert.equal(result.subScores[0].maxScore, 30);
    assert.equal(result.subScores[0].score, 50);

    assert.equal(result.subScores[1].points, 24);
    assert.equal(result.subScores[1].maxScore, 30);
    assert.equal(result.subScores[1].score, 80);

    assert.equal(result.subScores[2].points, 16);
    assert.equal(result.subScores[2].maxScore, 20);
    assert.equal(result.subScores[2].score, 80);

    assert.equal(result.subScores[3].points, 18);
    assert.equal(result.subScores[3].maxScore, 20);
    assert.equal(result.subScores[3].score, 90);
  });

  it('clamps out-of-bounds section scores before summing and computing percentages', () => {
    const result = computeRubricScoreFromSections({
      quantifiedImpact: { score: 99 },
      roleSkillsAlignment: { score: -5 },
      clarityActionVerbs: { score: 25 },
      formattingCompleteness: { score: Number.NaN },
    });

    assert.equal(result.subScores[0].points, 30);
    assert.equal(result.subScores[0].score, 100);
    assert.equal(result.subScores[1].points, 0);
    assert.equal(result.subScores[1].score, 0);
    assert.equal(result.subScores[2].points, 20);
    assert.equal(result.subScores[2].score, 100);
    assert.equal(result.subScores[3].points, 0);
    assert.equal(result.subScores[3].score, 0);
    assert.equal(result.overallScore, 50);
  });

  it('computeATSScore returns overallScore equal to sum of section points', () => {
    const result = computeATSScore(
      'Ali Raza\nali@example.com\nEducation: BS Computer Science\nSkills: Python, React, SQL\nProjects: Built web app reducing latency by 25%\nExperience: Intern',
      {
        name: 'Ali Raza',
        city: 'Lahore',
        education: [{ degree: 'BS Computer Science', institution: 'FAST' }],
        skills: ['Python', 'React', 'SQL'],
        experience_years: 0,
        projects: [{ title: 'Web App', description: 'Built web app' }],
        certifications: [],
      },
      ['Python', 'React', 'SQL', 'TypeScript']
    );

    const sumPoints = result.subScores.reduce(
      (acc, sub) => acc + (sub.points ?? 0),
      0
    );
    assert.equal(result.overallScore, sumPoints);
    for (const sub of result.subScores) {
      assert.equal(
        sub.score,
        Math.round(((sub.points ?? 0) / (sub.maxScore ?? 1)) * 100)
      );
    }
  });
});
