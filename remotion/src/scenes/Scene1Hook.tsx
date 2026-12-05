import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { NavyGridBackground } from '../components/Background';
import { CareerPilotLogo } from '../components/Logo';
import { COLORS, FONTS } from '../theme';

export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoSpring = spring({
    fps,
    frame,
    config: { damping: 16, stiffness: 120 },
  });

  const badgeSpring = spring({
    fps,
    frame: Math.max(0, frame - 8),
    config: { damping: 14, stiffness: 130 },
  });

  const line1Spring = spring({
    fps,
    frame: Math.max(0, frame - 22),
    config: { damping: 15, stiffness: 115 },
  });

  const line2Spring = spring({
    fps,
    frame: Math.max(0, frame - 36),
    config: { damping: 14, stiffness: 110 },
  });

  const underlineProgress = spring({
    fps,
    frame: Math.max(0, frame - 52),
    config: { damping: 18, stiffness: 90 },
  });

  const pillsSpring = spring({
    fps,
    frame: Math.max(0, frame - 68),
    config: { damping: 15, stiffness: 110 },
  });

  const pulseDot = 0.75 + 0.25 * Math.sin(frame * 0.18);

  return (
    <AbsoluteFill>
      <NavyGridBackground glowIntensity={1.15} glowPosition="split" />

      <AbsoluteFill
        style={{
          padding: '72px 110px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: logoSpring,
            transform: `translateY(${interpolate(logoSpring, [0, 1], [-18, 0])}px)`,
          }}
        >
          <CareerPilotLogo size={50} variant="dark" />
          <div
            style={{
              padding: '10px 20px',
              borderRadius: 999,
              border: '1px solid rgba(16, 185, 129, 0.35)',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              color: COLORS.emeraldLight,
              fontFamily: FONTS.mono,
              fontSize: 18,
              fontWeight: 500,
              letterSpacing: '0.03em',
            }}
          >
            PAKISTAN · ATS & JOB INTELLIGENCE
          </div>
        </div>

        {/* Center Hero */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 34,
            maxWidth: 1460,
            margin: '0 auto',
          }}
        >
          {/* Hook Pill */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 14,
              padding: '14px 30px',
              borderRadius: 999,
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              border: '1.5px solid rgba(16, 185, 129, 0.5)',
              boxShadow: '0 0 36px rgba(16, 185, 129, 0.22)',
              opacity: badgeSpring,
              transform: `scale(${interpolate(badgeSpring, [0, 1], [0.88, 1])}) translateY(${interpolate(
                badgeSpring,
                [0, 1],
                [20, 0]
              )}px)`,
            }}
          >
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                backgroundColor: COLORS.emerald,
                boxShadow: `0 0 ${14 * pulseDot}px ${COLORS.emerald}`,
              }}
            />
            <span
              style={{
                fontFamily: FONTS.body,
                fontSize: 28,
                fontWeight: 600,
                color: COLORS.emeraldSoft,
                letterSpacing: '-0.01em',
              }}
            >
              Built for Pakistani Students &amp; Graduates
            </span>
          </div>

          {/* Kinetic Main Headline */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 96,
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: '-0.035em',
                color: COLORS.white,
                opacity: line1Spring,
                transform: `translateY(${interpolate(line1Spring, [0, 1], [48, 0])}px)`,
              }}
            >
              Stop Guessing Why Your CV
            </div>

            <div
              style={{
                position: 'relative',
                display: 'inline-block',
                fontFamily: FONTS.display,
                fontSize: 102,
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: '-0.035em',
                color: COLORS.emerald,
                textShadow: '0 0 48px rgba(16, 185, 129, 0.4)',
                opacity: line2Spring,
                transform: `translateY(${interpolate(line2Spring, [0, 1], [54, 0])}px)`,
              }}
            >
              Gets Rejected.
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: -8,
                  height: 7,
                  borderRadius: 999,
                  width: `${interpolate(underlineProgress, [0, 1], [0, 100])}%`,
                  background: `linear-gradient(90deg, ${COLORS.emerald} 0%, ${COLORS.emeraldLight} 100%)`,
                  boxShadow: '0 0 20px rgba(16, 185, 129, 0.65)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Bottom Feature Pills */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 24,
            opacity: pillsSpring,
            transform: `translateY(${interpolate(pillsSpring, [0, 1], [28, 0])}px)`,
          }}
        >
          {[
            '100-Point ATS Audit',
            'Zero-Hallucination Evidence',
            '45+ Pakistani Employers',
          ].map((label) => (
            <div
              key={label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '14px 26px',
                borderRadius: 16,
                backgroundColor: 'rgba(30, 41, 59, 0.72)',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                color: '#E2E8F0',
                fontFamily: FONTS.body,
                fontSize: 22,
                fontWeight: 500,
              }}
            >
              <span
                style={{
                  color: COLORS.emerald,
                  fontWeight: 700,
                  fontSize: 22,
                }}
              >
                ✓
              </span>
              {label}
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
