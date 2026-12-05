import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { NavyGridBackground } from '../components/Background';
import { COLORS, FONTS } from '../theme';

interface EmployerCard {
  name: string;
  city: string;
  sector: string;
  role: string;
  matchPct?: string;
  badgeText: string;
  variant: 'eligible' | 'warning';
  initials: string;
}

const EMPLOYERS: EmployerCard[] = [
  {
    name: 'Systems Limited',
    city: 'Lahore',
    sector: 'IT & Software',
    role: 'Associate Software Engineer (Node.js / Next.js)',
    matchPct: '100% Match',
    badgeText: 'Eligible (Strong Fit)',
    variant: 'eligible',
    initials: 'SL',
  },
  {
    name: 'arbisoft',
    city: 'Lahore',
    sector: 'IT & Software',
    role: 'Junior Full-Stack Developer',
    matchPct: '100% Match',
    badgeText: 'Eligible (Strong Fit)',
    variant: 'eligible',
    initials: 'ab',
  },
  {
    name: 'NESPAK',
    city: 'Lahore',
    sector: 'Engineering & EPC',
    role: 'Junior Electrical / Civil Engineer',
    badgeText: 'Missing Mandatory License: PEC',
    variant: 'warning',
    initials: 'NP',
  },
  {
    name: 'Shifa International Hospital',
    city: 'Islamabad',
    sector: 'Healthcare & Clinical',
    role: 'Medical Officer / Clinical Resident',
    badgeText: 'Missing Mandatory License: PMDC',
    variant: 'warning',
    initials: 'SI',
  },
];

export const Scene4JobMatching: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerSpring = spring({
    fps,
    frame,
    config: { damping: 16, stiffness: 120 },
  });

  const pillSpring = spring({
    fps,
    frame: Math.max(0, frame - 10),
    config: { damping: 14, stiffness: 130 },
  });

  return (
    <AbsoluteFill>
      <NavyGridBackground glowIntensity={1.0} glowPosition="split" />

      <AbsoluteFill
        style={{
          padding: '56px 100px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 32,
        }}
      >
        {/* Header + Subtitle Pill */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div
            style={{
              opacity: headerSpring,
              transform: `translateY(${interpolate(headerSpring, [0, 1], [-22, 0])}px)`,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 18,
                fontWeight: 600,
                color: COLORS.emerald,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                marginBottom: 8,
              }}
            >
              PAKISTANI JOB MATCHING &amp; LICENSE GATES
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: FONTS.display,
                fontSize: 54,
                fontWeight: 700,
                color: COLORS.white,
                letterSpacing: '-0.025em',
              }}
            >
              Verified Roles. Real Eligibility Checks.
            </h2>
          </div>

          <div
            style={{
              padding: '10px 26px',
              borderRadius: 999,
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              border: '1.5px solid rgba(16, 185, 129, 0.45)',
              color: COLORS.emeraldSoft,
              fontFamily: FONTS.body,
              fontSize: 22,
              fontWeight: 600,
              opacity: pillSpring,
              transform: `scale(${interpolate(pillSpring, [0, 1], [0.9, 1])})`,
            }}
          >
            45+ Top Pakistani Institutions · 14 Career Sectors
          </div>
        </div>

        {/* 2x2 Employer Cards Grid */}
        <div
          style={{
            width: 1520,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 28,
          }}
        >
          {EMPLOYERS.map((emp, idx) => {
            const cardSpring = spring({
              fps,
              frame: Math.max(0, frame - (20 + idx * 14)),
              config: { damping: 14, stiffness: 115 },
            });

            const badgeSpring = spring({
              fps,
              frame: Math.max(0, frame - (34 + idx * 14)),
              config: { damping: 12, stiffness: 140 },
            });

            const isEligible = emp.variant === 'eligible';

            return (
              <div
                key={emp.name}
                style={{
                  backgroundColor: COLORS.white,
                  borderRadius: 26,
                  padding: '30px 34px',
                  boxShadow: '0 24px 60px rgba(0, 0, 0, 0.36)',
                  borderTop: `5px solid ${isEligible ? COLORS.emerald : COLORS.amber}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 22,
                  opacity: cardSpring,
                  transform: `translateY(${interpolate(cardSpring, [0, 1], [44, 0])}px) scale(${interpolate(
                    cardSpring,
                    [0, 1],
                    [0.95, 1]
                  )})`,
                }}
              >
                {/* Top row: Logo + Title + Match % */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 16,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                    <div
                      style={{
                        width: 60,
                        height: 60,
                        borderRadius: 16,
                        backgroundColor: COLORS.navy,
                        color: isEligible ? COLORS.emeraldLight : '#FCD34D',
                        fontFamily: FONTS.display,
                        fontSize: 22,
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {emp.initials}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div
                        style={{
                          fontFamily: FONTS.display,
                          fontSize: 29,
                          fontWeight: 700,
                          color: COLORS.navy,
                          lineHeight: 1.15,
                        }}
                      >
                        {emp.name}
                        {emp.name !== 'Shifa International Hospital' && (
                          <span style={{ color: COLORS.textSubtle, fontWeight: 600 }}>
                            {' '}
                            · {emp.city}
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          fontFamily: FONTS.body,
                          fontSize: 19,
                          color: COLORS.textMuted,
                          fontWeight: 500,
                        }}
                      >
                        {emp.role}
                      </div>
                    </div>
                  </div>

                  {emp.matchPct && (
                    <div
                      style={{
                        padding: '8px 16px',
                        borderRadius: 12,
                        backgroundColor: COLORS.emeraldSoft,
                        color: COLORS.emeraldText,
                        fontFamily: FONTS.mono,
                        fontSize: 19,
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {emp.matchPct}
                    </div>
                  )}
                </div>

                {/* Bottom row: Sector + Status Badge */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: 14,
                    borderTop: `1px solid ${COLORS.borderLight}`,
                  }}
                >
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 16,
                      color: COLORS.textSubtle,
                      fontWeight: 500,
                    }}
                  >
                    {emp.sector} · {emp.city}
                  </span>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '10px 18px',
                      borderRadius: 999,
                      backgroundColor: isEligible ? COLORS.emeraldSoft : COLORS.amberSoft,
                      border: `1.5px solid ${isEligible ? '#6EE7B7' : COLORS.amberBorder}`,
                      color: isEligible ? COLORS.emeraldText : COLORS.amberText,
                      fontFamily: FONTS.body,
                      fontSize: 17,
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      transform: `scale(${interpolate(badgeSpring, [0, 1], [0.85, 1])})`,
                      opacity: badgeSpring,
                    }}
                  >
                    <span>{isEligible ? '✓' : '⚠'}</span>
                    <span>{emp.badgeText}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
