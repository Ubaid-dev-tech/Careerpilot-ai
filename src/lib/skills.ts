import { getPool } from './db';

export interface SkillNormalizationMap {
  aliasToCanonical: Map<string, string>;
}

export async function loadSkillNormalizationMap(): Promise<SkillNormalizationMap> {
  const pool = getPool();
  const aliasToCanonical = new Map<string, string>();

  const [skillsRes, aliasesRes] = await Promise.all([
    pool.query<{ id: number; skill_name: string }>('SELECT id, skill_name FROM skills'),
    pool.query<{ alias_name: string; skill_name: string }>(
      `SELECT sa.alias_name, s.skill_name
       FROM skill_aliases sa
       JOIN skills s ON sa.skill_id = s.id`
    ),
  ]);

  for (const row of skillsRes.rows) {
    aliasToCanonical.set(row.skill_name.trim().toLowerCase(), row.skill_name.trim());
  }

  for (const row of aliasesRes.rows) {
    aliasToCanonical.set(row.alias_name.trim().toLowerCase(), row.skill_name.trim());
  }

  return { aliasToCanonical };
}

export function normalizeSkills(
  rawSkills: string[],
  aliasToCanonical: Map<string, string>
): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const skill of rawSkills) {
    const trimmed = skill.trim();
    if (!trimmed) continue;

    const canonical = aliasToCanonical.get(trimmed.toLowerCase()) ?? trimmed;
    const dedupeKey = canonical.toLowerCase();
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      normalized.push(canonical);
    }
  }

  return normalized;
}
