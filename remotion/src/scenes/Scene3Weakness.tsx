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

export const Scene3Weakness: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerSpring = spring({
    fps,
    frame,
    config: { damping: 16, stiffness: 120 },
  });

  const cardSpring = spring({
    fps,
    frame: Math.max(0, frame - 10),
    config: { damping: 15, stiffness: 115 },
  });

  const highlightSweep = spring({
    fps,
    frame: Math.max(0, frame - 34),
    config: { damping: 20, stiffness: 80 },
  });

  const fixSpring = spring({
    fps,
    frame: Math.max(0, frame - 66),
    config: { damping: 15, stiffness: 110 },
  });

  const pulse = 0.65 + 0.35 * Math.sin(frame * 0.22);

  return (
    <AbsoluteFill>
      <NavyGridBackground glowIntensity={1.0} glowPosition="center" />

      <AbsoluteFill
        style={{
          padding: '64px 120px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 36,
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
            opacity: headerSpring,
            transform: `translateY(${interpolate(headerSpring, [0, 1], [-22, 0])}px)`,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 19,
              fontWeight: 600,
              color: COLORS.emerald,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
            }}
          >
            ZERO-HALLUCINATION WEAKNESS DETECTION
          </span>
          <h2
            style={{
              margin: 0,
              fontFamily: FONTS.display,
              fontSize: 56,
              fontWeight: 700,
              color: COLORS.white,
              letterSpacing: '-0.025em',
            }}
          >
            Every Finding Is Grounded in Your Actual CV
          </h2>
        </div>

        {/* Main White Audit Card */}
        <div
          style={{
            width: 1420,
            backgroundColor: COLORS.white,
            borderRadius: 32,
            padding: '44px 52px',
            boxShadow: '0 32px 90px rgba(0, 0, 0, 0.45)',
            display: 'flex',
            flexDirection: 'column',
            gap: 30,
            opacity: cardSpring,
            transform: `scale(${interpolate(cardSpring, [0, 1], [0.94, 1])}) translateY(${interpolate(
              cardSpring,
              [0, 1],
              [34, 0]
            )}px)`,
          }}
        >
          {/* Card Top Row with Pulsing Badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 20,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  padding: '8px 16px',
                  borderRadius: 10,
                  backgroundColor: COLORS.amberSoft,
                  color: COLORS.amberText,
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  fontWeight: 700,
                  border: `1px solid ${COLORS.amberBorder}`,
                  whiteSpace: 'nowrap',
                }}
              >
                EXPERIENCE · MEDIUM IMPACT
              </div>
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 25,
                  fontWeight: 700,
                  color: COLORS.navy,
                }}
              >
                Duty-Focused Bullet Without Quantified Output
              </span>
            </div>

            {/* Pulsing Evidence Badge */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '11px 22px',
                borderRadius: 999,
                backgroundColor: COLORS.navy,
                border: `1.5px solid ${COLORS.emerald}`,
                boxShadow: `0 0 ${28 * pulse}px rgba(16, 185, 129, ${0.45 * pulse})`,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: '50%',
                  backgroundColor: COLORS.emerald,
                  boxShadow: `0 0 12px ${COLORS.emerald}`,
                  transform: `scale(${0.9 + 0.25 * pulse})`,
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 17,
                  fontWeight: 600,
                  color: COLORS.white,
                }}
              >
                Quoted CV Evidence · Actionable Fix — Zero Fake Claims
              </span>
            </div>
          </div>

          {/* Quoted Evidence Box */}
          <div
            style={{
              position: 'relative',
              borderRadius: 20,
              backgroundColor: COLORS.surface,
              border: `1.5px solid ${COLORS.borderLight}`,
              borderLeft: `6px solid ${COLORS.amber}`,
              padding: '28px 34px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 16,
                fontWeight: 600,
                color: COLORS.textSubtle,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              EXACT LINE QUOTED FROM UPLOADED CV (PAGE 1 · INTERNSHIP)
            </div>
            <div
              style={{
                position: 'relative',
                fontFamily: FONTS.mono,
                fontSize: 29,
                fontWeight: 500,
                color: COLORS.navy,
                lineHeight: 1.45,
                padding: '10px 16px',
                borderRadius: 12,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: `${interpolate(highlightSweep, [0, 1], [0, 100])}%`,
                  backgroundColor: 'rgba(245, 158, 11, 0.18)',
                  borderRadius: 12,
                }}
              />
              <span style={{ position: 'relative', zIndex: 1 }}>
                &ldquo;Assisted senior developers in debugging NodeJS API routes...&rdquo;
              </span>
            </div>
          </div>

          {/* Actionable Fix Box */}
          <div
            style={{
              borderRadius: 20,
              backgroundColor: '#ECFDF5',
              border: '1.5px solid #A7F3D0',
              padding: '28px 34px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              opacity: fixSpring,
              transform: `translateY(${interpolate(fixSpring, [0, 1], [24, 0])}px)`,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontFamily: FONTS.mono,
                  fontSize: 17,
                  fontWeight: 700,
                  color: COLORS.emeraldText,
                  letterSpacing: '0.06em',
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    backgroundColor: COLORS.emerald,
                    color: COLORS.white,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 14,
                  }}
                >
                  ✓
                </span>
                ACTIONABLE FIX · REWRITE WITH MEASURABLE IMPACT
              </div>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 16,
                  fontWeight: 600,
                  color: COLORS.emeraldDark,
                }}
              >
                +8 ATS Score Potential
              </span>
            </div>

            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 26,
                fontWeight: 600,
                color: COLORS.navy,
                lineHeight: 1.4,
              }}
            >
              &ldquo;Debugged and optimized 14 Node.js REST API routes using Express middleware,
              reducing p95 response latency by 32% and resolving 18 production edge cases.&rdquo;
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
