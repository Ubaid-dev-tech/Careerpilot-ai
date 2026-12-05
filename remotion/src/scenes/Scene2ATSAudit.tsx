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

const SUB_SCORES = [
  { name: 'Readability', value: 90, note: 'Clear action verbs & crisp bullet hierarchy' },
  { name: 'Formatting Safety', value: 92, note: 'Single-column ATS-safe layout verified' },
  { name: 'Section Completeness', value: 100, note: 'Education, Experience, Skills & Projects' },
  { name: 'Keyword Density', value: 85, note: 'Strong Node.js, TypeScript & SQL alignment' },
];

export const Scene2ATSAudit: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Header entrance
  const headerSpring = spring({
    fps,
    frame,
    config: { damping: 16, stiffness: 120 },
  });

  // Card entrance
  const cardSpring = spring({
    fps,
    frame: Math.max(0, frame - 6),
    config: { damping: 15, stiffness: 115 },
  });

  // Phase 1: Upload (0..42), Phase 2: Transform into Gauge + Bars (42..195)
  const uploadScanProgress = interpolate(frame, [10, 38], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const dashboardReveal = spring({
    fps,
    frame: Math.max(0, frame - 40),
    config: { damping: 16, stiffness: 110 },
  });

  const uploadOpacity = interpolate(dashboardReveal, [0, 0.45], [1, 0], {
    extrapolateRight: 'clamp',
  });

  // Circular gauge math
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const gaugeProgress = spring({
    fps,
    frame: Math.max(0, frame - 48),
    config: { damping: 20, stiffness: 65 },
  });
  const targetScore = 92;
  const currentScore = Math.round(interpolate(gaugeProgress, [0, 1], [0, targetScore]));
  const strokeDashoffset =
    circumference * (1 - interpolate(gaugeProgress, [0, 1], [0, targetScore / 100]));

  return (
    <AbsoluteFill>
      <NavyGridBackground glowIntensity={0.95} glowPosition="top" />

      <AbsoluteFill
        style={{
          padding: '60px 100px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 34,
        }}
      >
        {/* Section Title */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            opacity: headerSpring,
            transform: `translateY(${interpolate(headerSpring, [0, 1], [-24, 0])}px)`,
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
            TRANSPARENT 100-POINT ATS AUDIT
          </span>
          <h2
            style={{
              margin: 0,
              fontFamily: FONTS.display,
              fontSize: 58,
              fontWeight: 700,
              color: COLORS.white,
              letterSpacing: '-0.025em',
            }}
          >
            See Exactly How Parsers Score Your CV
          </h2>
        </div>

        {/* Clean White UI Card */}
        <div
          style={{
            position: 'relative',
            width: 1460,
            height: 670,
            backgroundColor: COLORS.white,
            borderRadius: 32,
            boxShadow:
              '0 32px 90px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.12)',
            overflow: 'hidden',
            opacity: cardSpring,
            transform: `scale(${interpolate(cardSpring, [0, 1], [0.94, 1])}) translateY(${interpolate(
              cardSpring,
              [0, 1],
              [30, 0]
            )}px)`,
          }}
        >
          {/* Top Window Bar */}
          <div
            style={{
              height: 58,
              backgroundColor: COLORS.surface,
              borderBottom: `1px solid ${COLORS.borderLight}`,
              padding: '0 32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 13, height: 13, borderRadius: '50%', backgroundColor: '#EF4444' }} />
              <span style={{ width: 13, height: 13, borderRadius: '50%', backgroundColor: '#F59E0B' }} />
              <span style={{ width: 13, height: 13, borderRadius: '50%', backgroundColor: '#10B981' }} />
              <span
                style={{
                  marginLeft: 14,
                  fontFamily: FONTS.mono,
                  fontSize: 16,
                  color: COLORS.textSubtle,
                }}
              >
                careerpilot.ai / ats-audit / Muhammad_Hamza_CV.pdf
              </span>
            </div>
            <div
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                backgroundColor: COLORS.emeraldSoft,
                color: COLORS.emeraldText,
                fontFamily: FONTS.body,
                fontSize: 15,
                fontWeight: 600,
              }}
            >
              PDF · DOCX Verified
            </div>
          </div>

          {/* PHASE 1: CV Upload Overlay */}
          {uploadOpacity > 0.01 && (
            <div
              style={{
                position: 'absolute',
                inset: '58px 0 0 0',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 26,
                backgroundColor: COLORS.white,
                opacity: uploadOpacity,
                transform: `scale(${interpolate(dashboardReveal, [0, 1], [1, 1.05])})`,
                zIndex: 10,
              }}
            >
              <div
                style={{
                  width: 680,
                  padding: '44px 48px',
                  borderRadius: 24,
                  border: `2.5px dashed ${COLORS.emerald}`,
                  backgroundColor: '#F0FDF4',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 18,
                }}
              >
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 20,
                    backgroundColor: COLORS.navy,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: COLORS.emerald,
                    fontFamily: FONTS.mono,
                    fontSize: 24,
                    fontWeight: 700,
                  }}
                >
                  PDF
                </div>
                <div
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: 30,
                    fontWeight: 700,
                    color: COLORS.navy,
                  }}
                >
                  Muhammad_Hamza_CV.pdf
                </div>
                <div
                  style={{
                    fontFamily: FONTS.body,
                    fontSize: 20,
                    color: COLORS.textMuted,
                  }}
                >
                  Supports PDF &amp; DOCX · Parsing sections &amp; keywords...
                </div>

                {/* Scan Bar */}
                <div
                  style={{
                    width: '100%',
                    height: 12,
                    borderRadius: 999,
                    backgroundColor: COLORS.borderLight,
                    overflow: 'hidden',
                    marginTop: 6,
                  }}
                >
                  <div
                    style={{
                      width: `${uploadScanProgress}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: `linear-gradient(90deg, ${COLORS.emeraldDark}, ${COLORS.emeraldLight})`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* PHASE 2: Live 92/100 ATS Gauge + 4 Progress Bars */}
          <div
            style={{
              height: 'calc(100% - 58px)',
              padding: '44px 56px',
              display: 'grid',
              gridTemplateColumns: '430px 1fr',
              gap: 56,
              alignItems: 'center',
              opacity: dashboardReveal,
              transform: `scale(${interpolate(dashboardReveal, [0, 1], [0.96, 1])})`,
            }}
          >
            {/* Left: Circular 92/100 Gauge */}
            <div
              style={{
                height: '100%',
                borderRadius: 24,
                backgroundColor: COLORS.navy,
                padding: '36px 28px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 24,
                boxShadow: '0 20px 48px rgba(15, 23, 42, 0.25)',
              }}
            >
              <div style={{ position: 'relative', width: 270, height: 270 }}>
                <svg width={270} height={270} viewBox="0 0 270 270">
                  <circle
                    cx={135}
                    cy={135}
                    r={radius}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.1)"
                    strokeWidth={22}
                  />
                  <circle
                    cx={135}
                    cy={135}
                    r={radius}
                    fill="none"
                    stroke={COLORS.emerald}
                    strokeWidth={22}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    transform="rotate(-90 135 135)"
                  />
                </svg>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <div
                    style={{
                      fontFamily: FONTS.display,
                      fontSize: 76,
                      fontWeight: 700,
                      color: COLORS.white,
                      lineHeight: 1,
                    }}
                  >
                    {currentScore}
                    <span
                      style={{
                        fontSize: 32,
                        color: '#94A3B8',
                        fontWeight: 600,
                      }}
                    >
                      /100
                    </span>
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      fontFamily: FONTS.mono,
                      fontSize: 15,
                      fontWeight: 600,
                      color: COLORS.emeraldLight,
                      letterSpacing: '0.08em',
                    }}
                  >
                    ATS SCORE
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: '10px 22px',
                  borderRadius: 999,
                  backgroundColor: 'rgba(16, 185, 129, 0.16)',
                  border: '1px solid rgba(16, 185, 129, 0.45)',
                  color: COLORS.emeraldLight,
                  fontFamily: FONTS.body,
                  fontSize: 20,
                  fontWeight: 600,
                }}
              >
                ATS Compatible · Strong
              </div>
            </div>

            {/* Right: 4 Animated Progress Bars */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 28,
              }}
            >
              {SUB_SCORES.map((item, idx) => {
                const barSpring = spring({
                  fps,
                  frame: Math.max(0, frame - (54 + idx * 10)),
                  config: { damping: 18, stiffness: 80 },
                });
                const widthPct = interpolate(barSpring, [0, 1], [0, item.value]);
                const displayNum = Math.round(widthPct);

                return (
                  <div
                    key={item.name}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                      opacity: interpolate(barSpring, [0, 0.3], [0, 1], {
                        extrapolateRight: 'clamp',
                      }),
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <span
                          style={{
                            fontFamily: FONTS.display,
                            fontSize: 28,
                            fontWeight: 700,
                            color: COLORS.navy,
                          }}
                        >
                          {item.name}
                        </span>
                        <span
                          style={{
                            fontFamily: FONTS.body,
                            fontSize: 18,
                            color: COLORS.textSubtle,
                          }}
                        >
                          {item.note}
                        </span>
                      </div>
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 28,
                          fontWeight: 700,
                          color: COLORS.emeraldDark,
                        }}
                      >
                        {displayNum}%
                      </span>
                    </div>

                    <div
                      style={{
                        width: '100%',
                        height: 18,
                        borderRadius: 999,
                        backgroundColor: COLORS.surfaceMuted,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${widthPct}%`,
                          height: '100%',
                          borderRadius: 999,
                          background: `linear-gradient(90deg, ${COLORS.navy} 0%, ${COLORS.emerald} 100%)`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
