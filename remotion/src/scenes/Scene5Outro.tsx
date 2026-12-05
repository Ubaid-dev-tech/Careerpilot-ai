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
import { COLORS, FONTS, VERCEL_URL } from '../theme';

export const Scene5Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoSpring = spring({
    fps,
    frame,
    config: { damping: 14, stiffness: 115 },
  });

  const taglineSpring = spring({
    fps,
    frame: Math.max(0, frame - 14),
    config: { damping: 15, stiffness: 110 },
  });

  const ctaSpring = spring({
    fps,
    frame: Math.max(0, frame - 28),
    config: { damping: 13, stiffness: 125 },
  });

  const urlSpring = spring({
    fps,
    frame: Math.max(0, frame - 42),
    config: { damping: 16, stiffness: 110 },
  });

  const shimmerX = interpolate(frame, [35, 105], [-220, 540], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'wrap',
  });

  const glowPulse = 0.85 + 0.15 * Math.sin(frame * 0.15);

  return (
    <AbsoluteFill>
      <NavyGridBackground glowIntensity={1.35} glowPosition="center" />

      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 38,
          padding: '80px 120px',
          textAlign: 'center',
        }}
      >
        {/* Hero Logo Lockup */}
        <div
          style={{
            opacity: logoSpring,
            transform: `scale(${interpolate(logoSpring, [0, 1], [0.85, 1])}) translateY(${interpolate(
              logoSpring,
              [0, 1],
              [26, 0]
            )}px)`,
          }}
        >
          <CareerPilotLogo size={104} variant="dark" />
        </div>

        {/* Tagline */}
        <h2
          style={{
            margin: 0,
            maxWidth: 1420,
            fontFamily: FONTS.display,
            fontSize: 44,
            fontWeight: 600,
            lineHeight: 1.25,
            color: '#E2E8F0',
            letterSpacing: '-0.02em',
            opacity: taglineSpring,
            transform: `translateY(${interpolate(taglineSpring, [0, 1], [24, 0])}px)`,
          }}
        >
          Evidence-Based CV Analysis &amp;{' '}
          <span style={{ color: COLORS.emeraldLight }}>Pakistani Job Matching</span>
        </h2>

        {/* Glowing CTA Button */}
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            padding: '26px 58px',
            borderRadius: 20,
            background: `linear-gradient(135deg, ${COLORS.emerald} 0%, ${COLORS.emeraldDark} 100%)`,
            boxShadow: `0 18px ${55 * glowPulse}px rgba(16, 185, 129, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.22)`,
            opacity: ctaSpring,
            transform: `scale(${interpolate(ctaSpring, [0, 1], [0.88, 1])})`,
          }}
        >
          {/* Shimmer sweep */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: shimmerX,
              width: 140,
              background:
                'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.35), transparent)',
              transform: 'skewX(-20deg)',
            }}
          />
          <span
            style={{
              position: 'relative',
              zIndex: 1,
              fontFamily: FONTS.display,
              fontSize: 36,
              fontWeight: 700,
              color: COLORS.white,
              letterSpacing: '-0.015em',
            }}
          >
            Analyze Your CV Free →
          </span>
        </div>

        {/* Live Vercel Link */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            padding: '14px 30px',
            borderRadius: 999,
            backgroundColor: 'rgba(30, 41, 59, 0.85)',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            opacity: urlSpring,
            transform: `translateY(${interpolate(urlSpring, [0, 1], [16, 0])}px)`,
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: COLORS.emerald,
            }}
          />
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 24,
              fontWeight: 600,
              color: COLORS.white,
              letterSpacing: '0.01em',
            }}
          >
            https://{VERCEL_URL}
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
